// Rota Certa - instalador e atalho para Windows (um único .exe)
//
// Dois cliques no "Instalar Rota Certa.exe":
//   - copia o programa para a pasta do usuário (não precisa de administrador);
//   - cria o ícone "Rota Certa" na Área de Trabalho e no Menu Iniciar;
//   - registra em "Aplicativos instalados" (para remover pelo Windows);
//   - abre o Rota Certa em janela própria (Edge ou Chrome, modo aplicativo).
// O ícone criado abre este mesmo programa, que só abre o Rota Certa.
//
// Compilar (vem com o Windows):
//   C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /target:winexe /win32icon:rota-certa.ico
//     /out:"Instalar Rota Certa.exe" /r:System.Windows.Forms.dll RotaCerta.cs
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Rota Certa")]
[assembly: AssemblyProduct("Rota Certa - Assistente de Contratações")]
[assembly: AssemblyDescription("Instala e abre o Rota Certa")]
[assembly: AssemblyCompany("Rota Certa")]
[assembly: AssemblyCopyright("© 2026 Rota Certa")]
[assembly: AssemblyVersion("1.3.0.0")]
[assembly: AssemblyFileVersion("1.3.0.0")]

static class RotaCerta
{
    const string Nome = "Rota Certa";
    const string Site = "https://contratacoes-cwb.github.io/";
    const string Endereco = Site + "?app=pc";
    const string ChaveRemover = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\RotaCerta";

    // Opções só para teste: --pasta DIR (instala e cria atalhos em DIR), --sem-abrir, --silencioso, --sem-registro
    static string pastaTeste;
    static bool semAbrir, silencioso, semRegistro;

    static string PastaPrograma
    {
        get { return pastaTeste != null ? Path.Combine(pastaTeste, "RotaCerta") : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RotaCerta"); }
    }
    static string ExeInstalado { get { return Path.Combine(PastaPrograma, Nome + ".exe"); } }
    static string[] Atalhos
    {
        get
        {
            if (pastaTeste != null) return new[] { Path.Combine(pastaTeste, Nome + ".lnk") };
            return new[] {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), Nome + ".lnk"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), Nome + ".lnk")
            };
        }
    }

    [STAThread]
    static int Main(string[] args)
    {
        bool desinstalar = false;
        for (int i = 0; i < args.Length; i++)
        {
            string a = args[i].ToLowerInvariant();
            if (a == "--desinstalar") desinstalar = true;
            else if (a == "--sem-abrir") semAbrir = true;
            else if (a == "--silencioso") silencioso = true;
            else if (a == "--sem-registro") semRegistro = true;
            else if (a == "--pasta" && i + 1 < args.Length) pastaTeste = args[++i];
        }

        try
        {
            if (desinstalar) { Desinstalar(); return 0; }

            string eu = Path.GetFullPath(Assembly.GetExecutingAssembly().Location);
            // Aberto pelo ícone (cópia instalada): só abre o Rota Certa.
            if (string.Equals(eu, Path.GetFullPath(ExeInstalado), StringComparison.OrdinalIgnoreCase))
            {
                Abrir();
                return 0;
            }

            if (File.Exists(ExeInstalado) && !silencioso)
            {
                DialogResult r = MessageBox.Show(
                    "O Rota Certa já está instalado neste computador.\n\n" +
                    "Sim: instalar de novo e abrir.\nNão: remover do computador.\nCancelar: não fazer nada.",
                    Nome, MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
                if (r == DialogResult.Cancel) return 0;
                if (r == DialogResult.No) { Desinstalar(); return 0; }
            }

            Instalar(eu);
            if (!silencioso)
                MessageBox.Show(
                    "Rota Certa instalado!\n\n" +
                    "O ícone \"Rota Certa\" está na Área de Trabalho e no Menu Iniciar.\n\n" +
                    "Ele vai abrir agora. Com internet ele guarda uma cópia, e depois\n" +
                    "funciona também sem internet.",
                    Nome, MessageBoxButtons.OK, MessageBoxIcon.Information);
            Abrir();
            return 0;
        }
        catch (Exception e)
        {
            if (!silencioso)
                MessageBox.Show("Não foi possível concluir: " + e.Message + "\n\nVocê também pode abrir pelo endereço:\n" + Site,
                    Nome, MessageBoxButtons.OK, MessageBoxIcon.Warning);
            else Console.Error.WriteLine(e);
            return 1;
        }
    }

    static void Instalar(string eu)
    {
        Directory.CreateDirectory(PastaPrograma);
        File.Copy(eu, ExeInstalado, true);

        foreach (string lnk in Atalhos)
        {
            string dir = Path.GetDirectoryName(lnk);
            if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
            CriarAtalho(lnk, ExeInstalado, "Rota Certa - Assistente de Contratações");
        }

        if (pastaTeste == null && !semRegistro)
        {
            using (RegistryKey k = Registry.CurrentUser.CreateSubKey(ChaveRemover))
            {
                k.SetValue("DisplayName", Nome);
                k.SetValue("DisplayVersion", "1.3.0");
                k.SetValue("Publisher", "Rota Certa");
                k.SetValue("DisplayIcon", ExeInstalado + ",0");
                k.SetValue("InstallLocation", PastaPrograma);
                k.SetValue("URLInfoAbout", Site);
                k.SetValue("UninstallString", "\"" + ExeInstalado + "\" --desinstalar");
                k.SetValue("NoModify", 1, RegistryValueKind.DWord);
                k.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }
        }
    }

    static void Desinstalar()
    {
        foreach (string lnk in Atalhos) { try { File.Delete(lnk); } catch { } }
        if (pastaTeste == null && !semRegistro) { try { Registry.CurrentUser.DeleteSubKeyTree(ChaveRemover, false); } catch { } }

        string eu = Path.GetFullPath(Assembly.GetExecutingAssembly().Location);
        bool rodandoDaPasta = eu.StartsWith(Path.GetFullPath(PastaPrograma), StringComparison.OrdinalIgnoreCase);
        if (rodandoDaPasta)
        {
            // não dá para apagar o próprio .exe em uso: apaga a pasta logo depois de fechar
            ProcessStartInfo p = new ProcessStartInfo("cmd.exe",
                "/c timeout /t 2 /nobreak >nul & rmdir /s /q \"" + PastaPrograma + "\"");
            p.CreateNoWindow = true; p.UseShellExecute = false; p.WindowStyle = ProcessWindowStyle.Hidden;
            Process.Start(p);
        }
        else { try { Directory.Delete(PastaPrograma, true); } catch { } }

        if (!silencioso)
            MessageBox.Show("Rota Certa removido deste computador.", Nome, MessageBoxButtons.OK, MessageBoxIcon.Information);
    }

    static void Abrir()
    {
        if (semAbrir) return;
        string nav = AcharNavegador();
        if (nav != null) Process.Start(new ProcessStartInfo(nav, "--app=" + Endereco) { UseShellExecute = false });
        else Process.Start(Endereco); // navegador padrão
    }

    static string AcharNavegador()
    {
        string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string[] candidatos = {
            Caminho("msedge.exe"),
            Path.Combine(pf86, @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(pf, @"Microsoft\Edge\Application\msedge.exe"),
            Caminho("chrome.exe"),
            Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"),
            Path.Combine(pf86, @"Google\Chrome\Application\chrome.exe"),
            Path.Combine(local, @"Google\Chrome\Application\chrome.exe")
        };
        foreach (string c in candidatos) if (!string.IsNullOrEmpty(c) && File.Exists(c)) return c;
        return null;
    }

    // Onde o Windows registrou o navegador (App Paths)
    static string Caminho(string exe)
    {
        foreach (RegistryKey raiz in new[] { Registry.CurrentUser, Registry.LocalMachine })
        {
            try
            {
                using (RegistryKey k = raiz.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\App Paths\" + exe))
                {
                    if (k == null) continue;
                    string v = k.GetValue(null) as string;
                    if (!string.IsNullOrEmpty(v)) return v.Trim('"');
                }
            }
            catch { }
        }
        return null;
    }

    static void CriarAtalho(string lnk, string alvo, string descricao)
    {
        Type t = Type.GetTypeFromProgID("WScript.Shell");
        object shell = Activator.CreateInstance(t);
        object a = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { lnk });
        Type ta = a.GetType();
        ta.InvokeMember("TargetPath", BindingFlags.SetProperty, null, a, new object[] { alvo });
        ta.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, a, new object[] { Path.GetDirectoryName(alvo) });
        ta.InvokeMember("IconLocation", BindingFlags.SetProperty, null, a, new object[] { alvo + ",0" });
        ta.InvokeMember("Description", BindingFlags.SetProperty, null, a, new object[] { descricao });
        ta.InvokeMember("Save", BindingFlags.InvokeMethod, null, a, null);
    }
}
