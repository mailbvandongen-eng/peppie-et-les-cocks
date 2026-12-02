// Rustig testen (regel R22): de headless Chrome van de greepbank-scripts en van alle andere browserscripts (via tools/omgeving.cjs) krijgt een lage prioriteit en maar een deel van de kernen,
// zodat wie achter de pc zit er niets van merkt.
//
//   const rustig = require("./rustig.cjs");
//   const b = await rustig.lanceer(puppeteer, { executablePath, args, ... });   // in plaats van puppeteer.launch(...)
//
// Hoe: node zet eerst zichzelf omlaag; Chrome en al zijn kindprocessen erven dat.
//   Windows: prioriteit "below normal" en een affiniteit (de bovenste helft van de kernen; GREEPBANK_KERNEN=4 voor een ander aantal).
//            Chrome zet zelf zijn renderers terug op Normal en zijn GPU-proces op AboveNormal; daarom loopt er een kleine
//            PowerShell-wacht mee die elke 3 s alle Chrome-processen onder de browser weer op "below normal" zet.
//   Linux/macOS: nice 10 (erft vanzelf, Chrome verandert dat niet); op Linux ook de affiniteit met taskset als die er is.
// GREEPBANK_RUSTIG=0 zet het uit.
const os = require("os"), { execFileSync, spawn } = require("child_process");
const AAN = process.env.GREEPBANK_RUSTIG !== "0";
const N = os.cpus().length, KERNEN = Math.max(1, Math.min(N, +process.env.GREEPBANK_KERNEN || Math.max(2, Math.floor(N / 2))));
/** Masker van de bovenste KERNEN kernen (de eerste kernen krijgen het meeste werk van Windows zelf). */
const MASKER = (() => { let m = 0n; for (let i = N - KERNEN; i < N; i++) m |= 1n << BigInt(i); return m; })();

function zetZelf() {
  try { os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}   // Windows: below normal; elders: nice 10
  try {
    if (process.platform === "win32") execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", `(Get-Process -Id ${process.pid}).ProcessorAffinity = ${MASKER}`], { stdio: "ignore", windowsHide: true });
    else if (process.platform === "linux") execFileSync("taskset", ["-p", MASKER.toString(16), String(process.pid)], { stdio: "ignore" });
  } catch {}   // geen taskset of geen rechten: dan alleen de lage prioriteit
}

/** Windows: houd alle Chrome-processen onder pid op "below normal" (en de affiniteit), tot de browser weg is. Geeft een stopfunctie. */
function bewaak(pid) {
  if (process.platform !== "win32" || !pid) return () => {};
  const ps = `$wortel = ${pid}; $m = [IntPtr]${MASKER}
while (Get-Process -Id $wortel -ErrorAction SilentlyContinue) {
  $alle = @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" -Property ProcessId,ParentProcessId)
  $ids = @($wortel); do { $n = $ids.Count; $ids = @($ids + @($alle | Where-Object { $ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId } | ForEach-Object { $_.ProcessId })) } while ($ids.Count -gt $n)
  foreach ($i in $ids) { try { $p = Get-Process -Id $i -ErrorAction Stop; if ($p.PriorityClass -ne 'BelowNormal') { $p.PriorityClass = 'BelowNormal' }; if ($p.ProcessorAffinity -ne $m) { $p.ProcessorAffinity = $m } } catch {} }
  Start-Sleep -Seconds 3
}`;
  const w = spawn("powershell", ["-NoProfile", "-NonInteractive", "-Command", ps], { stdio: "ignore", windowsHide: true });
  w.on("error", () => {});
  return () => { try { w.kill(); } catch {} };
}

/** puppeteer.launch, maar rustig. */
async function lanceer(puppeteer, opties) {
  if (!AAN) return puppeteer.launch(opties);
  zetZelf();
  const b = await puppeteer.launch(opties), stop = bewaak(b.process()?.pid);
  b.once("disconnected", stop); process.once("exit", stop);
  return b;
}
module.exports = { lanceer, KERNEN, AAN };
