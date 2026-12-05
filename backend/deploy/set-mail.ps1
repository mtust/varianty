# Sets up password-reset emails for varianty-backend (Cloud Run). Run in PowerShell: .\set-mail.ps1
$ErrorActionPreference = "Stop"
$project = "varianty-509014"
$region = "europe-central2"

$email = Read-Host "Gmail address for sending (e.g. varianty.app@gmail.com)"
$secure = Read-Host "Gmail app password (16 letters)" -AsSecureString
$pw = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)) -replace '\s', ''
if ($pw -notmatch '^[a-zA-Z]{16}$') {
    Write-Host "That isn't a Gmail app password (16 letters). Create one at https://myaccount.google.com/apppasswords (needs 2-Step Verification)."
    exit 1
}

$file = New-TemporaryFile
[IO.File]::WriteAllText($file.FullName, $pw)
gcloud secrets describe varianty-mail-password --project $project 2>$null | Out-Null
if ($LASTEXITCODE -eq 0) {
    gcloud secrets versions add varianty-mail-password --data-file="$($file.FullName)" --project $project
} else {
    gcloud secrets create varianty-mail-password --data-file="$($file.FullName)" --project $project
}
Remove-Item $file.FullName

$sa = gcloud run services describe varianty-backend --region $region --project $project --format="value(spec.template.spec.serviceAccountName)"
gcloud secrets add-iam-policy-binding varianty-mail-password --project $project --member="serviceAccount:$sa" --role=roles/secretmanager.secretAccessor

gcloud run services update varianty-backend --region $region --project $project `
  --update-env-vars "MAIL_USERNAME=$email,MAIL_FROM=$email" `
  --update-secrets MAIL_PASSWORD=varianty-mail-password:latest

Write-Host "Done. Password reset emails will be sent from $email"
