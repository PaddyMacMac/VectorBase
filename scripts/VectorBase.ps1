#Requires -Version 5.1
[CmdletBinding()]
param(
    [ValidateSet('Auto','Install','Check','Start','Stop','Status','Preview','Shortcut','ClearKey','ForgetPassword','InstallWsl')]
    [string]$Action = 'Auto',
    [switch]$CreateContainer,
    [switch]$NoAI,
    [switch]$NoBrowser,
    [switch]$KeepDatabase,
    [switch]$RememberPassword,
    [string]$DockerDesktopPath,
    [string]$ShortcutFolder = [Environment]::GetFolderPath('DesktopDirectory'),
    [ValidateRange(30,1800)][int]$TimeoutSeconds = 240
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$jar = Join-Path $root 'backend\target\vectorbase-1.0.0.jar'
$port = 8080
$homeUrl = "http://127.0.0.1:$port/"
$dbPort = 5435
$container = 'pgvector19'
$volume = 'tutorial-pg19-data'
$data = Join-Path $env:LOCALAPPDATA 'ClaireTech\Vectorbase'
$statePath = Join-Path $data 'launcher.json'
$dbFile = Join-Path $data 'postgres.dpapi'
$keyFile = Join-Path $data 'gemini.dpapi'
$log = Join-Path $data 'application.log'
$errLog = Join-Path $data 'errors.log'
$role = if ($env:SPRING_DATASOURCE_USERNAME) { $env:SPRING_DATASOURCE_USERNAME } else { 'postgres' }
$script:startedDb = $null

function Find-JavaRuntime {
    $paths = @()
    if ($env:JAVA_HOME) { $paths += "$env:JAVA_HOME\bin\java.exe" }
    $paths += @(Get-Command java.exe -All -ErrorAction SilentlyContinue | ForEach-Object { $_.Source })
    $paths += @(Get-ChildItem "$env:ProgramFiles\Eclipse Adoptium\jdk-27*\bin\java.exe" -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
    foreach ($path in $paths) {
        if (Test-Path -LiteralPath $path -PathType Leaf) {
            $version = & $path --version
            if ($LASTEXITCODE -eq 0 -and ($version -match '^(?:openjdk|java) 27[.\s]')) { return $path }
        }
    }
}

function Install-MissingTools {
    $packages = @()
    if (!(Find-JavaRuntime)) { $packages += 'EclipseAdoptium.Temurin.27.JDK' }
    if (!(Get-Command npm.cmd -ErrorAction SilentlyContinue)) { $packages += 'OpenJS.NodeJS.LTS' }
    if (!(Get-Command docker.exe -ErrorAction SilentlyContinue)) { $packages += 'Docker.DockerDesktop' }
    if (!$packages.Count) { return }
    if (!(Get-Command winget.exe -ErrorAction SilentlyContinue)) { throw 'Install App Installer or the missing tools manually. See README.md.' }
    foreach ($package in $packages) {
        if ((Read-Host "Install $package via WinGet? [y/N]") -ne 'y') { throw "Missing $package. See README.md." }
        & winget.exe install --exact --source winget --id $package
        if ($LASTEXITCODE -ne 0) { throw "WinGet could not install $package. See README.md." }
    }
    $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:Path
}

function Test-Installation {
    foreach ($file in (Join-Path $PSScriptRoot 'VectorBase.ico'),(Join-Path $root 'VectorBase.cmd')) {
        if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing $file. Extract the complete ZIP." }
    }
    if (!(Find-JavaRuntime)) { throw 'Java 27 is required. Run VectorBase.cmd Install.' }
    if (!(Get-Command docker.exe -ErrorAction SilentlyContinue)) { throw 'Docker Desktop is required. Run VectorBase.cmd Install.' }
    Write-Host 'Java 27, Docker CLI and packaged files found.'
}

function Install-DesktopLink {
    if (!$ShortcutFolder -or !(Test-Path -LiteralPath $ShortcutFolder -PathType Container)) { throw 'No shortcut folder available.' }
    $path = Join-Path $ShortcutFolder 'VectorBase.lnk'
    $shell = New-Object -ComObject WScript.Shell
    $link = $shell.CreateShortcut($path)
    if ((Test-Path -LiteralPath $path) -and $link.Description -ne 'VectorBase launcher by ClaireTech') {
        throw "Another shortcut already uses $path."
    }
    $link.TargetPath = Join-Path $root 'VectorBase.cmd'
    $link.Description = 'VectorBase launcher by ClaireTech'
    $link.WorkingDirectory = $root
    $link.IconLocation = (Join-Path $PSScriptRoot 'VectorBase.ico') + ',0'
    $link.Save()
    if (!(Test-Path -LiteralPath $path)) { throw 'Shortcut could not be saved.' }
    Write-Host "Shortcut saved to $path"
}

function Assert-LocalEngine {
    if ($env:DOCKER_HOST -and $env:DOCKER_HOST -notmatch '^npipe:/{4}\./pipe/') { throw 'Remote DOCKER_HOST refused.' }
    $endpoint = & docker.exe context inspect --format '{{.Endpoints.docker.Host}}'
    if ($LASTEXITCODE -ne 0 -or $endpoint -notmatch '^npipe:/{4}\./pipe/') { throw 'Select a local Docker Desktop context.' }
}

function Test-LinuxEngine {
    $ErrorActionPreference = 'Continue'
    $os = & docker.exe info --format '{{.OSType}}' 2>$null
    if ($LASTEXITCODE -ne 0) { return $false }
    if ($os -ne 'linux') { throw 'Switch Docker Desktop to Linux containers.' }
    return $true
}

function Start-LocalEngine {
    Assert-LocalEngine
    if (Test-LinuxEngine) { return }
    $exe = $DockerDesktopPath
    if (!$exe) {
        $exe = @("$env:ProgramFiles\Docker\Docker\Docker Desktop.exe",
            "$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe",
            "$env:LOCALAPPDATA\Programs\Docker\Docker\Docker Desktop.exe") |
            Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    }
    if (!$exe) { throw 'Open Docker Desktop, complete setup and retry.' }
    Start-Process -FilePath $exe -WindowStyle Hidden
    $timer = [Diagnostics.Stopwatch]::StartNew()
    while (!(Test-LinuxEngine)) {
        if ($timer.Elapsed.TotalSeconds -gt $TimeoutSeconds) { throw 'Docker timed out. Check Desktop prompts and WSL.' }
        Start-Sleep -Seconds 2
    }
    Assert-LocalEngine
}

function Get-DatabaseInfo {
    $names = & docker.exe ps -a --format '{{.Names}}'
    if ($LASTEXITCODE -ne 0) { throw 'Cannot list containers.' }
    if ($names -cnotcontains $container) { return }
    $lines = & docker.exe inspect --type container --format '{{.Id}} {{.State.Running}} {{.State.StartedAt}} {{json .HostConfig.PortBindings}}' $container
    if ($LASTEXITCODE -ne 0) { throw "Cannot inspect $container." }
    $parts = $lines -split ' ',4
    $binding = ($parts[3] | ConvertFrom-Json).PSObject.Properties['5432/tcp']
    if (!$binding -or !@($binding.Value | Where-Object { $_.HostPort -eq "$dbPort" -and $_.HostIp -in '127.0.0.1','0.0.0.0','' }).Count) {
        throw "$container must map PostgreSQL 5432 to local port $dbPort. No ports were changed."
    }
    return [pscustomobject]@{Id=$parts[0]; Running=($parts[1] -eq 'true'); Started=$parts[2]}
}

function Read-ProtectedValue([string]$Path) {
    $value = ConvertTo-SecureString -String ([IO.File]::ReadAllText($Path))
    try { return [Net.NetworkCredential]::new('', $value).Password }
    finally { $value.Dispose() }
}

function Save-Password([string]$Password) {
    $value = ConvertTo-SecureString -String $Password -AsPlainText -Force
    $temp = Join-Path $data ([IO.Path]::GetRandomFileName())
    try {
        [IO.File]::WriteAllText($temp,(ConvertFrom-SecureString -SecureString $value))
        if ([IO.File]::Exists($dbFile)) {
            [IO.File]::Replace($temp,$dbFile,[System.Management.Automation.Language.NullString]::Value)
        } else { [IO.File]::Move($temp,$dbFile) }
    } finally {
        $value.Dispose()
        if ([IO.File]::Exists($temp)) { [IO.File]::Delete($temp) }
    }
}

function Start-Database {
    $db = Get-DatabaseInfo
    if (!$db -and !$CreateContainer) {
        if ((Read-Host "$container was not found. Create a PostgreSQL 19 container using volume $volume? [y/N]") -ne 'y') {
            throw 'Creation cancelled. Check docker context ls if you expected an existing catalogue.'
        }
    }
    $password = $secrets['SPRING_DATASOURCE_PASSWORD']
    $save = $RememberPassword
    if (!$password -and (Test-Path -LiteralPath $dbFile)) { $password = Read-ProtectedValue $dbFile }
    if (!$password) {
        $inputValue = Read-Host "PostgreSQL password for $role (choose one for a new volume)" -AsSecureString
        try { $password = [Net.NetworkCredential]::new('', $inputValue).Password }
        finally { $inputValue.Dispose() }
        if (!$password) { throw 'A database password is required.' }
        if (!$save) { $save = (Read-Host 'Remember this database password for your Windows account? [y/N]') -eq 'y' }
    }
    if (!$db -or !$db.Running) {
        if (!$db) {
            $env:POSTGRES_USER = $role
            $env:POSTGRES_PASSWORD = $password
            try {
                $id = & docker.exe run -d --name $container -p "127.0.0.1:$($dbPort):5432" -e POSTGRES_USER -e POSTGRES_PASSWORD -e POSTGRES_DB=tutorial -v "$($volume):/var/lib/postgresql" pgvector/pgvector:pg19
                if ($LASTEXITCODE -ne 0) { throw 'Database creation failed. Check Docker, the image and port.' }
            } finally { Remove-Item Env:POSTGRES_USER,Env:POSTGRES_PASSWORD -ErrorAction SilentlyContinue }
        } else {
            $id = $db.Id
            & docker.exe start $id | Out-Null
            if ($LASTEXITCODE -ne 0) { throw "Could not start $container." }
        }
        $db = Get-DatabaseInfo
        if (!$db -or $db.Id -ne $id -or !$db.Running) { throw 'Database changed during startup. Check Docker.' }
        $script:startedDb = $db
    }
    $env:PGPASSWORD = $password
    try {
        $timer = [Diagnostics.Stopwatch]::StartNew()
        do {
            & docker.exe exec $db.Id pg_isready -q -h 127.0.0.1 -U $role -d postgres
            if (!$LASTEXITCODE) { break }
            if ($timer.Elapsed.TotalSeconds -ge 90) { throw 'PostgreSQL did not become ready.' }
            Start-Sleep -Seconds 1
        } while ($true)
        $psql = @('exec','-i','-e','PGPASSWORD',$db.Id,'psql','-X','-w','-h','127.0.0.1','-U',$role,'-v','ON_ERROR_STOP=1')
        "SELECT 'CREATE DATABASE tutorial' WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'tutorial')`n\gexec" | & docker.exe @psql -d postgres
        if ($LASTEXITCODE -ne 0) { throw 'Check the database password and role. Use ForgetPassword if saved credentials are outdated.' }
    } finally { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
    return [pscustomobject]@{Password=$password;Save=$save}
}

function Stop-OwnedDatabase($Database) {
    if ($KeepDatabase -or !$Database) { return }
    Assert-LocalEngine
    $db = Get-DatabaseInfo
    if ($db -and $db.Running -and $db.Id -eq $Database.Id -and $db.Started -eq $Database.Started) {
        & docker.exe stop --timeout 60 $db.Id | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Database stop failed. Run Stop again.' }
        Write-Host "Stopped $container. The volume is intact."
    }
}

function Get-ManagedProcess($State) {
    if (!$State) { return }
    $id = [int]$State.ProcessId
    $proc = Get-Process -Id $id -ErrorAction SilentlyContinue
    if (!$proc -or $proc.ProcessName -ne 'java' -or $proc.StartTime.ToUniversalTime().Ticks.ToString() -ne $State.Ticks) { return }
    $info = Get-CimInstance -ClassName Win32_Process -Filter "ProcessId=$id"
    if (!$info -or !$info.CommandLine -or !$info.CommandLine.Contains("-Dvectorbase.launch=$($State.Token)") -or !$info.CommandLine.Contains($State.Jar)) {
        throw 'Cannot verify Java ownership. No process was stopped.'
    }
    return $proc
}

function Stop-ManagedApp($State) {
    if (!$State) { Write-Host 'VectorBase is already stopped.'; return }
    $process = Get-ManagedProcess $State
    if ($process) {
        $process.Kill()
        if (!$process.WaitForExit(15000)) { throw 'The server has not stopped. Retry Stop.' }
    }
    Stop-OwnedDatabase $State.Database
    Remove-Item -LiteralPath $statePath
    Write-Host 'VectorBase stopped.'
}

function Build-Application {
    if (!(Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'Node.js 22 or later is required. Run VectorBase.cmd Install.' }
    $java = Find-JavaRuntime
    $env:JAVA_HOME = Split-Path -Parent (Split-Path -Parent $java)
    Push-Location (Join-Path $root 'frontend')
    try {
        & npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
        & npm.cmd run build
        if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed.' }
    } finally { Pop-Location }
    Push-Location (Join-Path $root 'backend')
    try {
        & .\mvnw.cmd clean package '-DskipTests'
        if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $jar)) { throw 'Backend build failed.' }
    } finally { Pop-Location }
}

function Start-Server {
    if ([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains $port) {
        throw "Port $port is in use. No existing process was stopped."
    }
    Test-Installation
    Build-Application
    Start-LocalEngine
    $process = $null
    try {
        $db = Start-Database
        $env:SPRING_DATASOURCE_USERNAME = $role
        $env:SPRING_DATASOURCE_PASSWORD = $db.Password
        $env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:$dbPort/tutorial?ApplicationName=vectorbase"
        $env:SERVER_ADDRESS = '127.0.0.1'
        $env:SERVER_PORT = "$port"
        $env:VECTORBASE_KEY_MODE = 'normal'
        if ($NoAI) { $env:VECTORBASE_KEY_MODE = 'disabled' }
        elseif ($secrets['GEMINI_API_KEY']) {
            $env:GEMINI_API_KEY = $secrets['GEMINI_API_KEY']
            $env:VECTORBASE_KEY_MODE = 'environment'
        } elseif (Test-Path -LiteralPath $keyFile) { $env:GEMINI_API_KEY = Read-ProtectedValue $keyFile }
        $token = [guid]::NewGuid().ToString('N')
        $argsList = @("-Dvectorbase.launch=$token",'-jar',('"{0}"' -f $jar))
        if ($NoAI) { $argsList += '--catalogue.key=' }
        $java = Find-JavaRuntime
        foreach ($file in @($log,$errLog)) {
            if (Test-Path -LiteralPath $file) { Move-Item -LiteralPath $file -Destination "$file.previous" -Force }
        }
        $process = Start-Process -FilePath $java -WorkingDirectory $root -ArgumentList $argsList -WindowStyle Hidden -PassThru -RedirectStandardOutput $log -RedirectStandardError $errLog
        Remove-Item Env:SPRING_DATASOURCE_PASSWORD,Env:GEMINI_API_KEY -ErrorAction SilentlyContinue
        $state = [pscustomobject]@{ProcessId=$process.Id;Ticks=$process.StartTime.ToUniversalTime().Ticks.ToString();Token=$token;Jar=$jar;Database=$script:startedDb}
        $state | ConvertTo-Json | Set-Content -LiteralPath $statePath -Encoding UTF8
        $timer = [Diagnostics.Stopwatch]::StartNew()
        while ($true) {
            if ($process.HasExited -or $timer.Elapsed.TotalSeconds -gt $TimeoutSeconds) { throw "Startup failed. See $log and $errLog." }
            try {
                $probe = Invoke-RestMethod -Uri ($homeUrl+'api/ai/settings/database') -TimeoutSec 4
                $page = Invoke-WebRequest -UseBasicParsing -Uri $homeUrl -TimeoutSec 4
                if ($probe.databaseName -eq 'tutorial' -and $probe.distance -eq 1 -and $page.Content -match 'VectorBase') { break }
            } catch { }
            Start-Sleep -Seconds 1
        }
        if ($db.Save) { Save-Password $db.Password }
        Write-Host "VectorBase is ready at $homeUrl"
    } catch {
        if ($process -and !$process.HasExited) { $process.Kill(); [void]$process.WaitForExit(10000) }
        Stop-OwnedDatabase $script:startedDb
        if (Test-Path -LiteralPath $statePath) { Remove-Item -LiteralPath $statePath }
        throw
    }
}

function Invoke-Launcher {
    $state = $null
    if (Test-Path -LiteralPath $statePath) { $state = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json }
    switch ($Action) {
        'Preview' { Install-MissingTools; Push-Location (Join-Path $root 'frontend'); try { & npm.cmd ci; if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }; & npm.cmd run demo; if ($LASTEXITCODE -ne 0) { throw 'Preview build failed.' } } finally { Pop-Location }; Start-Process -FilePath (Join-Path $root 'frontend\demo\index.html'); return }
        'InstallWsl' {
            & wsl.exe --install --no-distribution
            if ($LASTEXITCODE -notin 0,3010) { throw 'Check elevation and WSL support.' }
            Write-Host 'Restart Windows if prompted, then run VectorBase.cmd again.'
            return
        }
        'Install' { Install-MissingTools; Test-Installation; Install-DesktopLink; return }
        'Shortcut' { Install-DesktopLink; return }
        'Check' {
            Test-Installation
            Assert-LocalEngine
            if (!(Test-LinuxEngine)) { throw 'Start Docker Desktop first.' }
            $db = Get-DatabaseInfo
            if (!$db) { Write-Host "No $container. Start will ask before creating it." }
            else { Write-Host "$container mapped to $dbPort. Running: $($db.Running)" }
            return
        }
        'ClearKey' { if (Test-Path -LiteralPath $keyFile) { Remove-Item -LiteralPath $keyFile }; Write-Host 'Saved API key cleared. Restart to apply.'; return }
        'ForgetPassword' { if (Test-Path -LiteralPath $dbFile) { Remove-Item -LiteralPath $dbFile }; Write-Host 'Saved database password cleared.'; return }
        'Stop' { Stop-ManagedApp $state; return }
    }
    $running = Get-ManagedProcess $state
    if ($Action -eq 'Status') {
        if ($running) { Write-Host "Running at $homeUrl (PID $($running.Id))" } else { Write-Host 'Stopped' }
        return
    }
    if ($running) {
        if ($Action -eq 'Auto') {
            $choice = Read-Host 'VectorBase is running. [O]pen, [S]top or [Q]uit this menu'
            if ($choice -eq 's') { Stop-ManagedApp $state; return }
            if ($choice -ne 'o' -and $choice) { return }
        }
        Write-Host "Already running at $homeUrl"
    } else {
        if ($state) { Stop-ManagedApp $state }
        if ($Action -eq 'Auto') { Install-MissingTools }
        Start-Server
    }
    if (!$NoBrowser) { Start-Process -FilePath $homeUrl }
}

# Serialise launches across shells and keep credentials out of unrelated child processes.
[void][IO.Directory]::CreateDirectory($data)
$lock = [IO.File]::Open((Join-Path $data 'launcher.lock'),'OpenOrCreate','ReadWrite','None')
$secrets = @{}
try {
    foreach ($name in 'GEMINI_API_KEY','GOOGLE_API_KEY','PGPASSWORD','POSTGRES_PASSWORD','SPRING_DATASOURCE_PASSWORD','CATALOG_KEY') {
        $secrets[$name] = [Environment]::GetEnvironmentVariable($name)
        Remove-Item "Env:$name" -ErrorAction SilentlyContinue
    }
    Invoke-Launcher
} finally {
    $lock.Dispose()
}

