using System;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Xml.Linq;
using Windows.Devices.Radios;

class Program
{
    [DllImport("bthprops.cpl")]
    [return: MarshalAs(UnmanagedType.Bool)]
    static extern bool BluetoothEnableIncomingConnections(
        IntPtr hRadio, bool enabled
    );

    [DllImport("bthprops.cpl")]
    [return: MarshalAs(UnmanagedType.Bool)]
    static extern bool BluetoothEnableDiscovery(
        IntPtr hRadio, bool enabled
    );

    [DllImport("BluetoothApis.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
        static extern bool BthpEnableConnectableAndDiscoverable(
        IntPtr hRadio, bool enabled1, bool enabled2
    );

    static async Task Main(string[] args)
    {
        var radios = await Radio.GetRadiosAsync();

        if (isFlagExists(args, "--enable")) {
            bool state = getFlagState(args, "--enable");

            foreach (var radio in radios)
            {
                if (radio.Kind == RadioKind.Bluetooth)
                {
                    Console.WriteLine($"name: {radio.Name}");
                    Console.WriteLine($"state: {radio.State}");
                    Console.WriteLine($"target: {state}");
                    Console.WriteLine($"result: {await radio.SetStateAsync(state ? RadioState.On : RadioState.Off)}");
                    Console.WriteLine($"new state: {radio.State}");
                }
            }

            if (state)
            {
                bool incoming = BluetoothEnableIncomingConnections(
                    IntPtr.Zero,
                    true
                );
                Console.WriteLine($"Incoming connections: {incoming}");

                bool discovery = BluetoothEnableDiscovery(
                    IntPtr.Zero,
                    true
                );
                Console.WriteLine($"Discoverable: {discovery}");

                try
                {
                    bool BthpEnableConnectableAndDiscoverable_res = BthpEnableConnectableAndDiscoverable(
                        IntPtr.Zero,
                        true, true
                    );
                    Console.WriteLine($"BthpEnableConnectableAndDiscoverable: {BthpEnableConnectableAndDiscoverable_res}");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"Fatal: {ex}");
                    Environment.ExitCode = 1;
                }
                
                await Task.Delay(Timeout.Infinite);
            }
        }
    }

    static string? GetArgValue(string[] args, string name)
    {
        int index = Array.IndexOf(args, name);
        if (index >= 0 && index < args.Length - 1)
            return args[index + 1];
        return null;
    }

    static bool getFlagState(string[] args, string name)
    {
        bool enableValue = false;
        bool parsed = bool.TryParse(GetArgValue(args, name), out enableValue);
        return parsed ? enableValue : false;
    }

    static bool isFlagExists(string[] args, string name)
    {
        return Array.Exists(args, arg => arg == name);
    }
}
