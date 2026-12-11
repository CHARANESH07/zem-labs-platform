$ErrorActionPreference = 'Continue'
$base = 'http://localhost:3000'
$out = 'C:\zemlabsss\New folder\.qa\smoke2'

$resp = Invoke-WebRequest -UseBasicParsing "$base/api/auth/login" -Method Post -ContentType 'application/json' -Body '{"email":"admin@zemlabs","password":"Zemlabs@123"}'
$sess = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$ck = New-Object System.Net.Cookie
$ck.Name = 'zem_session'
$ck.Value = ($resp.Headers.'Set-Cookie' -split ';')[0].Split('=')[1]
$ck.Domain = 'localhost'
$ck.Path = '/'
$sess.Cookies.Add((New-Object System.Uri($base)), $ck)

$key = "verify-logo-fix-$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())"
$body = @{ documentType = 'quotation'; projectId = 'cmsr9ykkg000bwg6czoxgq1nl'; clientId = 'cmsr94rvy0005wg6cy8nwytdm'; idempotencyKey = $key } | ConvertTo-Json
$gen = Invoke-WebRequest -UseBasicParsing -WebSession $sess "$base/api/generate" -Method Post -ContentType 'application/json' -Body $body
Write-Output "generate status: $($gen.StatusCode)"
$gen.Content | Set-Content "$out\gen2.json"
$gj = ($gen.Content | ConvertFrom-Json).data
Write-Output "docId: $($gj.documentId) number: $($gj.documentNumber) jobId: $($gj.jobId)"

$docId = $gj.documentId
$dg = $null
for ($i = 0; $i -lt 20; $i++) {
  Start-Sleep -Seconds 1
  try { $dg = Invoke-RestMethod -WebSession $sess "$base/api/documents/$docId" } catch { continue }
  if ($dg.status -ne 'GENERATED') { Write-Output "doc status: $($dg.status) storagePath: $($dg.storagePath)"; break }
}
if (-not $dg) { Write-Output "no doc detail"; exit 1 }

$dl = Invoke-WebRequest -UseBasicParsing -WebSession $sess -MaximumRedirection 5 "$base/api/documents/$docId/download"
$bytes = $dl.RawContentStream.ToArray();
[System.IO.File]::WriteAllBytes("$out\qtn-fixed.pdf", $bytes)
Write-Output "download status: $($dl.StatusCode) bytes: $($bytes.Length)"