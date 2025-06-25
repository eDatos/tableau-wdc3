# Script para instalar certificado y conector en Tableau Desktop
# Requiere permisos de administrador

param(
    [string]$CertificateUrl = "https://www3.gobiernodecanarias.org/istac/tableau-wdc3/tableau-wdc3.cer",
    [string]$ConnectorUrl = "https://www3.gobiernodecanarias.org/istac/tableau-wdc3/edatos-wdc3.taco"
)

# URLs para los archivos (usar parámetros o valores por defecto)
$CERTIFICATE_URL = $CertificateUrl
$CONNECTOR_URL = $ConnectorUrl

# Función para verificar permisos de administrador
function Test-Administrator {
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# Función para solicitar permisos de administrador
function Request-Administrator {
    if (-NOT (Test-Administrator)) {
        Write-Host "Este script requiere permisos de administrador." -ForegroundColor Red
        Write-Host "Relanzando con permisos elevados..." -ForegroundColor Yellow

        $arguments = "-NoExit -File `"$($MyInvocation.ScriptName)`""

        # Preservar parámetros al relanzar con permisos elevados
        if ($CertificateUrl -ne "https://estadisticas.arte-consultores.com/tableau-wdc3/tableau-wdc3.cer") {
            $arguments += " -CertificateUrl `"$CertificateUrl`""
        }
        if ($ConnectorUrl -ne "https://estadisticas.arte-consultores.com/tableau-wdc3/edatos-wdc3.taco") {
            $arguments += " -ConnectorUrl `"$ConnectorUrl`""
        }

        Start-Process PowerShell -Verb RunAs -ArgumentList $arguments
        exit
    }
}

# Función para encontrar la instalación más reciente de Tableau
function Get-LatestTableauInstallation {
    Write-Host "Buscando instalaciones de Tableau Desktop..." -ForegroundColor Cyan

    $tableauBasePath = "C:\Program Files\Tableau"

    if (-not (Test-Path $tableauBasePath)) {
        throw "No se encontró la carpeta base de Tableau en: $tableauBasePath"
    }

    $tableauDirs = Get-ChildItem -Path $tableauBasePath -Directory | Where-Object { $_.Name -like "Tableau*" -and $_.Name -notlike "*Public*" }

    if ($tableauDirs.Count -eq 0) {
        throw "No se encontraron instalaciones de Tableau Desktop"
    }

    # Ordenar por versión (asumiendo formato Tableau YYYY.X)
    $latestTableau = $tableauDirs | Sort-Object Name -Descending | Select-Object -First 1

    $tableauPath = $latestTableau.FullName
    Write-Host "Instalación de Tableau encontrada: $tableauPath" -ForegroundColor Green

    return $tableauPath
}

# Función para encontrar la carpeta de conectores del usuario
function Get-TableauConnectorsPath {
    Write-Host "Buscando carpeta de conectores de Tableau..." -ForegroundColor Cyan

    $username = $env:USERNAME
    $connectorsPath = "C:\Users\$username\Documents\Mi repositorio de Tableau\Conectores"

    if (-not (Test-Path $connectorsPath)) {
        Write-Host "La carpeta de conectores no existe. Creándola..." -ForegroundColor Yellow
        New-Item -Path $connectorsPath -ItemType Directory -Force | Out-Null
    }

    Write-Host "Carpeta de conectores: $connectorsPath" -ForegroundColor Green
    return $connectorsPath
}

# Función para descargar el conector .taco
function Get-TableauConnector {
    param(
        [string]$Url,
        [string]$DestinationPath
    )

    Write-Host "Descargando conector Tableau (.taco)..." -ForegroundColor Cyan

    $connectorFileName = "edatos-wdc3.taco"
    $connectorPath = Join-Path $DestinationPath $connectorFileName

    try {
        # Verificar si el conector ya existe
        if (Test-Path $connectorPath) {
            Write-Host "El conector ya existe. Eliminando versión anterior..." -ForegroundColor Yellow
            Remove-Item $connectorPath -Force
        }

        # Descargar conector
        Write-Host "Descargando desde: $Url" -ForegroundColor Gray
        Invoke-WebRequest -Uri $Url -OutFile $connectorPath -UseBasicParsing

        if (Test-Path $connectorPath) {
            $fileSize = (Get-Item $connectorPath).Length
            Write-Host "Conector descargado exitosamente: $connectorPath" -ForegroundColor Green
            Write-Host "Tamaño del archivo: $([math]::Round($fileSize/1KB, 2)) KB" -ForegroundColor Gray
            return $true
        } else {
            throw "Error al descargar el conector"
        }
    }
    catch {
        Write-Host "Error al descargar el conector: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

function Get-Certificate {
    param(
        [string]$Url,
        [string]$DestinationPath
    )

    Write-Host "Descargando certificado desde: $Url" -ForegroundColor Cyan

    try {
        $certFileName = "tableau-wdc3.cer"
        $certPath = Join-Path $DestinationPath $certFileName

        # Crear carpeta temporal si no existe
        if (-not (Test-Path $DestinationPath)) {
            New-Item -Path $DestinationPath -ItemType Directory -Force | Out-Null
        }

        # Descargar certificado
        Invoke-WebRequest -Uri $Url -OutFile $certPath -UseBasicParsing

        if (Test-Path $certPath) {
            Write-Host "Certificado descargado exitosamente: $certPath" -ForegroundColor Green
            return $certPath
        } else {
            throw "Error al descargar el certificado"
        }
    }
    catch {
        throw "Error al descargar el certificado: $($_.Exception.Message)"
    }
}

# Función para remover atributo de solo lectura
function Remove-ReadOnlyAttribute {
    param([string]$FilePath)

    Write-Host "Verificando atributos del archivo cacerts..." -ForegroundColor Cyan

    if (Test-Path $FilePath) {
        $file = Get-Item $FilePath
        if ($file.IsReadOnly) {
            Write-Host "Removiendo atributo de solo lectura..." -ForegroundColor Yellow
            Set-ItemProperty -Path $FilePath -Name IsReadOnly -Value $false
            Write-Host "Atributo de solo lectura removido" -ForegroundColor Green
        } else {
            Write-Host "El archivo no tiene atributo de solo lectura" -ForegroundColor Green
        }
    } else {
        throw "No se encontró el archivo cacerts en: $FilePath"
    }
}

# Función para instalar el certificado
function Install-Certificate {
    param(
        [string]$TableauPath,
        [string]$CertificatePath
    )

    Write-Host "Instalando certificado en Tableau..." -ForegroundColor Cyan

    $keytoolPath = Join-Path $TableauPath "bin\jre\bin\keytool.exe"
    $cacertsPath = Join-Path $TableauPath "bin\jre\lib\security\cacerts"

    # Verificar que keytool existe
    if (-not (Test-Path $keytoolPath)) {
        throw "No se encontró keytool.exe en: $keytoolPath"
    }

    # Verificar que cacerts existe
    if (-not (Test-Path $cacertsPath)) {
        throw "No se encontró cacerts en: $cacertsPath"
    }

    # Remover atributo de solo lectura
    Remove-ReadOnlyAttribute -FilePath $cacertsPath

    # Primero, intentar eliminar el certificado existente si ya existe
    Write-Host "Verificando si el certificado ya existe..." -ForegroundColor Yellow
    $checkArgs = @(
        "-list",
        "-alias", "tableau-wdc3",
        "-cacerts",
        "-storepass", "changeit"
    )

    $checkProcess = Start-Process -FilePath $keytoolPath -ArgumentList $checkArgs -Wait -PassThru -NoNewWindow -RedirectStandardOutput "check_output.txt" -RedirectStandardError "check_error.txt"

    if ($checkProcess.ExitCode -eq 0) {
        Write-Host "El certificado ya existe. Eliminando el anterior..." -ForegroundColor Yellow

        $deleteArgs = @(
            "-delete",
            "-alias", "tableau-wdc3",
            "-cacerts",
            "-storepass", "changeit",
            "-noprompt"
        )

        $deleteProcess = Start-Process -FilePath $keytoolPath -ArgumentList $deleteArgs -Wait -PassThru -NoNewWindow -RedirectStandardOutput "delete_output.txt" -RedirectStandardError "delete_error.txt"

        if ($deleteProcess.ExitCode -eq 0) {
            Write-Host "Certificado anterior eliminado exitosamente" -ForegroundColor Green
        } else {
            $deleteError = Get-Content "delete_error.txt" -ErrorAction SilentlyContinue
            Write-Host "Advertencia: No se pudo eliminar el certificado anterior: $deleteError" -ForegroundColor Yellow
        }

        # Limpiar archivos temporales
        Remove-Item "delete_output.txt" -ErrorAction SilentlyContinue
        Remove-Item "delete_error.txt" -ErrorAction SilentlyContinue
    }

    # Limpiar archivos de verificación
    Remove-Item "check_output.txt" -ErrorAction SilentlyContinue
    Remove-Item "check_error.txt" -ErrorAction SilentlyContinue

    # Ahora instalar el nuevo certificado usando -cacerts
    $importArgs = @(
        "-import",
        "-alias", "tableau-wdc3",
        "-file", "`"$CertificatePath`"",
        "-cacerts",
        "-storepass", "changeit",
        "-noprompt"
    )

    Write-Host "Instalando nuevo certificado..." -ForegroundColor Yellow

    try {
        $process = Start-Process -FilePath $keytoolPath -ArgumentList $importArgs -Wait -PassThru -NoNewWindow -RedirectStandardOutput "keytool_output.txt" -RedirectStandardError "keytool_error.txt"

        # Leer salida del comando
        $output = Get-Content "keytool_output.txt" -ErrorAction SilentlyContinue
        $error = Get-Content "keytool_error.txt" -ErrorAction SilentlyContinue

        if ($process.ExitCode -eq 0) {
            Write-Host "Certificado instalado exitosamente!" -ForegroundColor Green
            if ($output) { Write-Host "Salida: $output" -ForegroundColor Gray }
            return $true
        } else {
            Write-Host "Error al instalar el certificado (Código: $($process.ExitCode))" -ForegroundColor Red
            if ($error) { Write-Host "Error: $error" -ForegroundColor Red }
            if ($output) { Write-Host "Salida: $output" -ForegroundColor Gray }
            return $false
        }

    }
    catch {
        throw "Error al ejecutar keytool: $($_.Exception.Message)"
    }
    finally {
        # Limpiar archivos temporales
        Remove-Item "keytool_output.txt" -ErrorAction SilentlyContinue
        Remove-Item "keytool_error.txt" -ErrorAction SilentlyContinue
    }
}

# Función principal
function Main {
    try {
        Write-Host "=== INSTALADOR CONECTOR TABLEAU WDC3 ===" -ForegroundColor Magenta
        Write-Host ""
        Write-Host "URLs configuradas:" -ForegroundColor Cyan
        Write-Host "  Certificado: $CERTIFICATE_URL" -ForegroundColor Gray
        Write-Host "  Conector: $CONNECTOR_URL" -ForegroundColor Gray
        Write-Host ""

        # 1. Verificar permisos de administrador
        Request-Administrator
        Write-Host "Permisos de administrador verificados" -ForegroundColor Green
        Write-Host ""

        # 2. Encontrar instalación de Tableau
        $tableauPath = Get-LatestTableauInstallation
        Write-Host ""

        # 3. Encontrar carpeta de conectores
        $connectorsPath = Get-TableauConnectorsPath
        Write-Host ""

        # 4. Descargar certificado
        $tempPath = $env:TEMP
        $certificatePath = Get-Certificate -Url $CERTIFICATE_URL -DestinationPath $tempPath
        Write-Host ""
        
        # 5. Descargar conector .taco
        $connectorResult = Get-TableauConnector -Url $CONNECTOR_URL -DestinationPath $connectorsPath
        Write-Host ""
        
        # 6-8. Instalar certificado
        $installResult = Install-Certificate -TableauPath $tableauPath -CertificatePath $certificatePath
        Write-Host ""
        
        # Limpiar archivo temporal del certificado
        Remove-Item $certificatePath -ErrorAction SilentlyContinue
        
        if ($installResult -and $connectorResult) {
            Write-Host "=== PROCESO COMPLETADO EXITOSAMENTE ===" -ForegroundColor Green
            Write-Host ""
            Write-Host "✅ El certificado ha sido instalado en Tableau Desktop." -ForegroundColor Cyan
            Write-Host "✅ El conector edatos-wdc3.taco ha sido descargado a la carpeta de conectores." -ForegroundColor Cyan
            Write-Host ""
            Write-Host "Es recomendable reiniciar Tableau Desktop para que los cambios surtan efecto." -ForegroundColor Yellow
            Write-Host "Puede cerrar esta ventana." -ForegroundColor Green
        } elseif ($installResult -and -not $connectorResult) {
            Write-Host "=== PROCESO COMPLETADO PARCIALMENTE ===" -ForegroundColor Yellow
            Write-Host ""
            Write-Host "✅ El certificado ha sido instalado correctamente." -ForegroundColor Green
            Write-Host "❌ Hubo problemas al instalar el conector." -ForegroundColor Red
        } elseif (-not $installResult -and $connectorResult) {
            Write-Host "=== PROCESO COMPLETADO PARCIALMENTE ===" -ForegroundColor Yellow
            Write-Host ""
            Write-Host "❌ Hubo problemas al instalar el certificado." -ForegroundColor Red
            Write-Host "✅ El conector ha sido descargado correctamente." -ForegroundColor Green
        } else {
            Write-Host "=== PROCESO COMPLETADO CON ERRORES ===" -ForegroundColor Red
            Write-Host ""
            Write-Host "❌ Hubo problemas durante la instalación del certificado." -ForegroundColor Red
            Write-Host "❌ Hubo problemas al descargar el conector." -ForegroundColor Red
            Write-Host ""
            Write-Host "Revisa los mensajes de error anteriores." -ForegroundColor Yellow
        }
        
    }
    catch {
        Write-Host ""
        Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host ""
        Write-Host "El proceso no se pudo completar correctamente." -ForegroundColor Red
    }
}

# Ejecutar función principal
Main
