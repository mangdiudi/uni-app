$files = Get-ChildItem -Path '.\ai-recipr-images' -Recurse -File
foreach ($f in $files) {
    $sizeKB = [math]::Round($f.Length / 1KB, 1)
    Write-Host "$($f.FullName) => $sizeKB KB"
}
$total = ($files | Measure-Object -Property Length -Sum).Sum
Write-Host "TOTAL => $([math]::Round($total / 1KB, 1)) KB"
