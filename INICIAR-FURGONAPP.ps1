<#
.SYNOPSIS
  Inicia la interfaz y el servidor de FurgonApp.
.PARAMETER Presentacion
  Carga el escenario ficticio para exponer; conserva los datos existentes.
.PARAMETER OmitirCompilacion
  Usa la compilación que ya exista en este computador.
#>
param([switch]$Presentacion, [switch]$OmitirCompilacion)
& (Join-Path $PSScriptRoot 'start.ps1') -Presentation:$Presentacion -SkipBuild:$OmitirCompilacion
