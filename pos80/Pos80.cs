// Single-purpose Windows spooler for MediLab X. Only accepts 512-dot monochrome rows.
// Receipt text never goes into command line arguments, job titles or temporary files.
using System;
using System.ComponentModel;
using System.IO;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Text;

internal static class Pos80
{
    const int Stride = 64;
    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    struct Doc { public string name, output, type; }

    [DllImport("winspool.drv", CharSet=CharSet.Unicode, SetLastError=true)]
    static extern bool OpenPrinter(string name, out IntPtr printer, IntPtr defaults);
    [DllImport("winspool.drv", CharSet=CharSet.Unicode, SetLastError=true)]
    static extern int StartDocPrinter(IntPtr printer, int level, ref Doc doc);
    [DllImport("winspool.drv", SetLastError=true)]
    static extern bool StartPagePrinter(IntPtr printer);
    [DllImport("winspool.drv", SetLastError=true)]
    static extern bool WritePrinter(IntPtr printer, IntPtr data, int length, out int count);
    [DllImport("winspool.drv", SetLastError=true)]
    static extern bool EndPagePrinter(IntPtr printer);
    [DllImport("winspool.drv", SetLastError=true)]
    static extern bool EndDocPrinter(IntPtr printer);
    [DllImport("winspool.drv", SetLastError=true)]
    static extern bool AbortPrinter(IntPtr printer);
    [DllImport("winspool.drv", SetLastError=true)]
    static extern bool ClosePrinter(IntPtr printer);

    static void Check(bool ok) { if(!ok) throw new Win32Exception(Marshal.GetLastWin32Error()); }
    static byte[] Raster(Stream input, bool test)
    {
        var image = new MemoryStream();
        byte[] block = new byte[8192];
        int n;
        while((n=input.Read(block,0,block.Length))>0) {
            if(image.Length+n > Stride*8000) throw new InvalidDataException("Receipt too long.");
            image.Write(block,0,n);
        }
        byte[] bits=image.ToArray();
        int rows=bits.Length/Stride;
        if(bits.Length%Stride!=0 || rows<120 || (test && rows>650))
            throw new InvalidDataException("Check receipt image size.");
        int dark=0;
        foreach(byte b in bits) for(int v=b;v>0;v&=v-1) dark++;
        if(dark<512 || dark>bits.Length*4.4)
            throw new InvalidDataException("Blank or invalid receipt image.");
        // Fixed command boundaries. The caller cannot supply a command stream.
        using(var job=new MemoryStream()) {
            var w=new BinaryWriter(job);
            w.Write(new byte[]{27,64,27,97,1}); // Reset, centre
            if(test) w.Write(Encoding.ASCII.GetBytes("POS-80 DIRECT TEST\n"));
            for(int y=0;y<rows;y+=128){
                int band=Math.Min(128,rows-y);
                w.Write(new byte[]{29,118,48,0,Stride,0,(byte)band,0});
                w.Write(bits,y*Stride,band*Stride);
            }
            w.Write(new byte[]{27,100,4,29,86,0}); // Advance four lines then one full cut
            w.Flush();
            return job.ToArray();
        }
    }

    static int Print(string name, string copy, byte[] bytes)
    {
        IntPtr handle;
        Check(OpenPrinter(name,out handle,IntPtr.Zero));
        bool started=false;
        try {
            var doc=new Doc { name="MediLab X - "+copy, output=null, type="RAW" };
            int id=StartDocPrinter(handle,1,ref doc);
            Check(id!=0);
            started=true;
            Check(StartPagePrinter(handle));
            var pin=GCHandle.Alloc(bytes,GCHandleType.Pinned);
            try {
                int written=0;
                while(written<bytes.Length){
                    int count;
                    Check(WritePrinter(handle,IntPtr.Add(pin.AddrOfPinnedObject(),written),bytes.Length-written,out count));
                    if(count<=0 || count>bytes.Length-written) throw new IOException("Incomplete spool data.");
                    written+=count;
                }
            } finally { pin.Free(); }
            Check(EndPagePrinter(handle));
            Check(EndDocPrinter(handle));
            started=false;
            return id;
        } finally {
            if(started) AbortPrinter(handle);
            ClosePrinter(handle);
        }
    }
    static int Main(string[] args)
    {
        try {
            if(args.Length!=2 || (args[1]!="test" && args[1]!="patient" && args[1]!="centre"))
                throw new ArgumentException("Expected a device and copy type.");
            bool check=args[0]=="--encode";
            if(!check && !Regex.IsMatch(args[0],@"\APOS[- _]?80(?: \(Copy [0-9]+\))?\z",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant))
                throw new ArgumentException("Select the POS-80 printer.");
            var bytes=Raster(Console.OpenStandardInput(),args[1]=="test");
            if(check) Console.OpenStandardOutput().Write(bytes,0,bytes.Length);
            else Console.WriteLine("QUEUED "+Print(args[0],args[1],bytes));
            return 0;
        } catch(Exception e) { Console.Error.WriteLine(e.Message);return 1; }
    }
}
