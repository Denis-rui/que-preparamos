# ¿Qué Preparamos?

**Encuentra ideas para cocinar con los ingredientes que tienes en casa.**

La aplicación permite encontrar recetas de comidas, bebidas, cócteles y postres a partir de los ingredientes que tienes disponibles. Puedes conocer qué ingredientes te faltan, explorar diferentes alternativas y seguir las instrucciones de cada preparación desde tu dispositivo móvil.

Está pensada para estudiantes, jóvenes independientes, amas de casa y cualquier persona que busque nuevas ideas para cocinar.

## Funcionalidades previstas

- **Exploración de recetas:** busca recetas por nombre, categoría y subcategoría.
- **Recomendaciones por ingredientes:** selecciona los ingredientes que tienes disponibles y descubre qué recetas puedes preparar y qué ingredientes te faltan.
- **Preparación guiada:** consulta cantidades, porciones, tiempo de preparación y escucha las instrucciones paso a paso.
- **Recetas favoritas:** guarda tus recetas preferidas, sincronízalas con tu cuenta y descárgalas para consultarlas sin conexión a internet.
- **Gestión de recetas:** crea, edita y guarda tus propias recetas como borradores o recetas privadas.
- **Publicación de recetas:** envía tus recetas a revisión para compartirlas con la comunidad y recibe notificaciones sobre su estado.
- **Valoraciones:** califica y comparte las recetas publicadas.

## Tecnologías

| Tecnología | Uso |
| --- | --- |
| React Native | Desarrollo de la aplicación móvil. |
| Expo | Desarrollo y compilación de la aplicación. |
| Axios | Comunicación con la API REST. |
| TanStack Query | Consulta y gestión de datos remotos. |
| Laravel | Desarrollo de la API REST. |
| MariaDB | Gestión de la base de datos. |

## Sobre el proyecto

Desarrollamos ¿Qué Preparamos? como parte del curso de Programación de Aplicaciones Móviles, a partir de una necesidad cotidiana de nuestro entorno: decidir qué cocinar con los ingredientes disponibles en casa.

A lo largo del proyecto trabajamos en el análisis de las necesidades de los usuarios, el diseño de las interfaces, el desarrollo de la aplicación y la realización de pruebas en dispositivos móviles.

## Instalación y ejecución

Si deseas ejecutar la aplicación en tu equipo o continuar con su desarrollo, sigue los siguientes pasos:

### Requisitos previos

- Git.
- Node.js 24.3 o una versión posterior de la rama 24.
- npm.
- Un dispositivo Android o un emulador.
- Android Studio y JDK para la compilación local en Android.
- Acceso a la API del proyecto.

### 1. Clonar el repositorio

```bash
git clone https://github.com/Denis-rui/que-preparamos.git
```
### 2. Instalar las dependencias

```bash
npm install
```

### 3. Configurar las variables de entorno

Crea un archivo `.env` en la raíz del proyecto tomando como referencia el archivo `.env.example`. Comunicate con nosotros para darte estas variables.

### 4. Ejecutar la aplicación

Para realizar una prueba con Expo Go, ejecuta el siguiente comando y escanea el código QR desde un dispositivo compatible.

```bash
npx expo start --go
```

Para utilizar las funcionalidades que requieren módulos nativos, conecta un dispositivo Android con la depuración USB habilitada o inicia un emulador y ejecuta:

```bash
npx expo run:android
```

Una vez instalada la versión de desarrollo, podrás iniciar el proyecto en las siguientes sesiones mediante:

```bash
npx expo start
```

> [!NOTE]
> Expo Go presenta limitaciones para el inicio de sesión con Google y las notificaciones push en Android. Para probar estas funcionalidades se recomienda utilizar una compilación de desarrollo con las credenciales correspondientes.







