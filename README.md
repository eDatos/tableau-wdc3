# Tableau WDC v3

[TOC]

Esta nueva versión del conector de Tableau se ejecuta en local, y únicamente en instancias de Tableau Desktop (de pago,
con licencia) o Tableau Prep Builder/Server. No se ejecutará en Tableau Public.

Para incorporar el conector a Tableau hay que copiar el fichero `.taco` y pegarlo en la ruta correspondiente:

| Tableau Desktop                                                                   | Tableau Prep Builder                                                               | Tableau Server, Tableau Prep Conductor, Tableau Prep Flow Authoring |
|-----------------------------------------------------------------------------------|------------------------------------------------------------------------------------|---------------------------------------------------------------------|
| Windows: `C:\Users\[Windows User]\Documents\Mi repositorio de Tableau\Connectors` | Windows: `C:\Users\[Windows User]\Documents\My Tableau Prep Repository\Connectors` | Windows: `C:\Archivos de Programa\Tableau\Conectores`               |
| macOS: `/Users/[user]/Documents/Mi repositorio de Tableau/Connectors`             | MacOS: `/Usuarios//Documentos/Mi repositorio de Tableau Prep/Conectores`           | Linux: `/opt/tableau/connectors`                                    |

Fuente: [Conectores creados con el SDK de Conector de datos web 3.0](https://help.tableau.com/current/pro/desktop/es-es/examples_wdc_connector_sdk.htm) ([Web Archive](https://web.archive.org/web/20240607105200/https://help.tableau.com/current/pro/desktop/es-es/examples_wdc_connector_sdk.htm)).

## Ejecutar el proyecto en local por primera vez

> **ℹ️ Nota**
>
> Debes ejecutar los siguientes comandos desde `tableau/tableauwdc3/connector`

1. Instalar las dependencias:
   ```shell
   npm install
   ```

2. Ejecutar la app (cada cambio requiere un build):
   ```shell
   npm run build
   npm run start
   ```

## Empaquetar la app

Los siguientes comandos crearán un archivo `.taco`, sin firmar, que se puede distribuir y ejecutar en Tableau Desktop:

```shell
npm run build
npm run pack
```

## Ejecutar el proyecto en Tableau

Tableau Desktop (min: v2024) debe estar instalado y debe tener una licencia válida. El comando se encargará de limpiar,
compilar, empaquetar y ejecutar la app en Tableau:

```shell
npm run tableau
```

Si solo se desea ejecutar la app en Tableau sin los pasos previos se puede ejecutar

```shell
npm run exec
```

También es posible ejecutar la app copiando y pegando el paquete del proyecto (fichero `.taco`) a la ruta
correspondiente que se menciona en el encabezado. Para que Tableau cargue el conector (al no estar firmado) es necesario
ejecutar Tableau con las flags que se mencionan a continuación:

```powershell
"C:\Program Files\Tableau\Tableau 2024.1\bin\tableau.exe" -DDisableVerifyConnectorPluginSignature=true
```

### Firma del conector para ejecutarlo en Tableau

El conector se puede firmar con un certificado firmado por una entidad de confianza, o por un certificado autofirmado.
En el primer caso, se debe seguir la guía que figura
en https://help.tableau.com/current/api/webdataconnector/en-us/docs/wdc_packaging.html.

Para el segundo caso se puede emplear el comando `keytool` o el programa Keystore Explorer para crear una clave privada
y un certificado con el cual firmar el programa. Por simplicidad se usará `keytool` para crear un certificado
autofirmado y añadirlo a la tienda de certificados de Tableau, y `jarsigner` para firmar el conector.

```shell
# Crear un certificado autofirmado y añadirlo al cacerts de Tableau
# Ruta de ejemplo donde está localizado para la versión 2024.2: 
# "C:\Program Files\Tableau\Tableau 2024.2\bin\jre\lib\security\cacerts" 
keytool -genkeypair -alias mi_certificado -keyalg RSA -keysize 2048 -sigalg SHA256withRSA -validity 365 -ext EKU=codeSigning -keystore <ruta cacerts de Tableau> -storepass changeit -dname "CN=Tableau WDC, C=ES"

# Firma del conector
jarsigner -keystore <ruta cacerts de Tableau> <ruta conector taco> mi_certificado -storepass changeit

# Verificar que el conector está firmado
jarsigner -verify -verbose -keystore  <ruta cacerts de Tableau> -storepass changeit <ruta conector taco>
```

Fuente: [Tableau SDK Docs: Run your under development connector](https://tableau.github.io/connector-plugin-sdk/docs/run-taco#run-your-under-development-connector) ([Web Archive](https://web.archive.org/web/20231206045415/https://tableau.github.io/connector-plugin-sdk/docs/run-taco#run-your-under-development-connector))

## Depuración

Para depurar la app (el frontend), idealmente se puede hacer desde el navegador, poniendo breakpoints en el código
fuente donde sea necesario después de ejecutar la app con un `npm run start`.

No es posible depurar los handlers (el backend) directamente. Se puede comprobar el funcionamiento a través de logs
(véase el apartado de [Logging](#logging)) o tests.

### `devMode`

Por defecto la aplicación únicamente muestra los entornos de producción. Para mostrar los entornos de desarrollo se
puede escribir `toggleDevMode()` en la consola del navegador una vez levantado el conector o directamente alterando la
variable del fichero [hooks/useDevMode.ts](app%2Fhooks%2FuseDevMode.ts).

## Logging

Cuando se inicia un conector se genera un archivo de logs que es bastante útil para revisar el funcionamiento del
conector. La ubicación de los logs depende de dónde se ejecute el conector.

- En el proyecto: `tableauwdc3/logs/EPS`
- En Tableau Desktop: `C:/Users/<User>/Documents/Mi Repositorio de Tableau/Registros/EPS`

Cada vez que se inicia el conector se crea una nueva carpeta con un identificador único de la ejecución. Dentro de la
carpeta `log` están los logs del frontend, mientras que en `log/EPS` están los logs del backend (los handlers).

## Solución de problemas

### No se está encontrando la definición de una clase o función desde `./handlers/`

Toda la lógica que sea requerida por los _fetchers_ o _parsers_ dentro de `./handlers/` debe estar dentro de la carpeta
o de lo contrario causará un error del siguiente estilo:

```json
{
    "ts": "2024-06-07T13:56:50.108Z",
    "pid": "169560",
    "sev": "error",
    "sourceName": "Extractor.3178f31d-7b2e-4231-9a3a-1748cd791e53",
    "v": "{'Status Code': 'UNHEALTHY', 'Error Source': 'client', 'EPS Error Code': 'P6WNIRTU', 'Error Message': 'Failure in sandbox pipeline. CodelistParser.parse failed. getLocalisedString is not defined'}"
}
```

### El conector no aparece en Tableau Desktop

Puede ser debido a varios motivos. Puede ser de ayuda revisar el log de Tableau, localizado
en `C:\Users\<Usuario>\Documents\Mi Repositorio de Tableau\Registros`.

### Internal Server Error

Si ejecutas `npm run start` y encuentras este error:

```
[Status Code] CANCELLED
[Error Source] client
[EPS Error Code] OD3MMIGV
[Error Message] Error: Internal Server Error

Stacktrace: Error: Internal Server Error
    at Request.callback (C:\Users\User\tableau\tableauwdc3\connector\node_modules\@tableau\taco-toolkit\node_modules\superagent\lib\node\index.js:921:17)
    at C:\Users\User\tableau\tableauwdc3\connector\node_modules\@tableau\taco-toolkit\node_modules\superagent\lib\node\index.js:1165:20
    at IncomingMessage.<anonymous> (C:\Users\User\tableau\tableauwdc3\connector\node_modules\@tableau\taco-toolkit\node_modules\superagent\lib\node\parsers\json.js:22:7)
    at IncomingMessage.emit (node:events:532:35)
    at endReadableNT (node:internal/streams/readable:1346:12)
    at processTicksAndRejections (node:internal/process/task_queues:83:21)
```

Puede deberse a múltiples motivos. Asegúrate de:

- Haber compilado los archivos del proyecto con `npm run build` antes de ejecutar `npm run start`.
- No tener ejecutándose una instancia previa del conector. Puede suceder que al finalizar el proceso la app no se
  cierre automáticamente, lo que causa un problema al levantarla de nuevo.

Para comprobar el error concreto se puede depurar el fichero
`tableauwdc3/connector/node_modules/@tableau/taco-toolkit/node_modules/superagent/lib/node/index.js` añadiendo un
breakpoint en la línea 914 y ejecutando en modo `npm run start` en modo debug (véase
la [Configuración de IntelliJ](https://www.jetbrains.com/help/idea/run-debug-configuration-npm.html)).

### Fallo al compilar:

`Connector handlers failed to build: BuildError. Failed to resolve <module> Origin: @parcel/core.`

```
> build
> taco-scripts build --verbose --log-level debug

Start building taco connector
Compiling app and handlers...
Compiling app with default parcel config at: C:\Users\<user>\istac\tableau\tableauwdc3\connector\node_modules\@tableau\taco-toolkit\node_modules\@parcel\config-default\index.json
Compiling handlers with default parcel config at: C:\Users\<user>\istac\tableau\tableauwdc3\connector\node_modules\@tableau\taco-toolkit\node_modules\@parcel\config-default\index.json
Failed to build connector/handlers

[Status Code] CANCELLED
[Error Source] client
[EPS Error Code] ZUWGQ7DL
[Error Message] Connector handlers failed to build: BuildError. Failed to resolve '@tableau/taco-toolkit/handlers' from './tmp/CodelistParser.ts'. Origin: @parcel/core. Code import {

...

globalRefs["CodelistParser"] = CodelistParser, At C:\Users\<user>\istac\tableau\tableauwdc3\connector\tmp\CodelistParser.ts, [Ln 9, Col 8]. Cannot load file './handlers' from module '@tableau/taco-toolkit'. Hints: . Origin: @parcel/resolver-default.

Stacktrace: undefined
```

Este problema se debe a que la versión 2.1.0 de taco-toolkit tiene un problema de parseado de los imports del
módulo `@tableau/taco-toolkit` de los archivos en la carpeta `./handlers/`. Estos imports **solo** deben usar comillas
simples y no deben usar punto y coma al final de la sentencia para evitar el error. Ejemplo:

- Forma incorrecta. Comillas dobles y punto y coma no pueden aparecer en esta sentencia
  ```ts
  import { Fetcher, type FetchOptions, FetchUtils, log } from "@tableau/taco-toolkit/handlers";
  ```

- Forma correcta. Comillas simples y sin `;`
  ```ts
  import { Fetcher, type FetchOptions, FetchUtils, log } from '@tableau/taco-toolkit/handlers'
  ```

## Proceso de release y versionado

Actualmente, en el proyecto tenemos dos lugares donde actualizamos la versión del conector:

- En `pom.xml`
- En `connector/connector.json`

**La versión que se debe considerar como oficial es la que está en `pom.xml`**, ya que es la que se usa para
sobrescribir la que figura en `connector.json` que luego se empaqueta en el `.taco` que se distribuye.

Cuando se realiza un `mvn clean install` esta versión se copia automáticamente al fichero `connector.json`, pero es
posible que esta versión no se vea reflejada después del proceso de release.
