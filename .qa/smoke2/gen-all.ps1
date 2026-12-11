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

$projectId = 'cmsr9ykkg000bwg6czoxgq1nl'
$clientId = 'cmsr94rvy0005wg6cy8nwytdm'

foreach ($type in @('invoice','receipt','agreement','lawyer','sow','pack')) {
  $key = "verify-${type}-$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())$type"
  $body = @{ documentType = $type; projectId = $projectId; clientId = $clientId; idempotencyKey = $key } | ConvertTo-Json
  try {
    $gen = Invoke-WebRequest -UseBasicParsing -WebSession $sess "$base/api/generate" -Method Post -ContentType 'application/json' -Body $body
    $gj = ($gen.Content | ConvertFrom-Json).data
    Write-Output "$type => status $($gen.StatusCode) doc $($gj.documentNumber) id $($gj.documentId)"
    Set-Content "$out\gen-$type.json" $gen.Content
  } catch {
    Write-Output "$type => ERROR $($_.Exception.Message)"
  }
}