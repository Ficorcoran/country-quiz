# Country Quiz

An interactive geography learning application featuring a rotatable 3D globe. The goal is to help users learn country locations through repeated practice.

Available for play at https://ficorcoran.github.io/country-quiz/



## Features

- Interactive 3D globe with rotation and zoom controls
- Randomized country identification questions
- Visual feedback for correct and incorrect answers
- Three attempts per question
- Automatic rotation to reveal missed countries
- Persistent highlighting of correctly identified countries during each quiz
- Repetition of missed countries

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Webpage structure |
| CSS3 | Styling and layout |
| JavaScript | Quiz logic and user interaction |
| [Globe.gl](https://globe.gl/) | Interactive 3D globe rendering |
| [Three.js](https://threejs.org/) | Underlying 3D graphics engine |
| [GitHub Pages](https://pages.github.com/) | Web hosting |

## Data and Assets

- **[Natural Earth](https://www.naturalearthdata.com/)** — Admin 0 country boundaries at 1:110 million scale, provided in GeoJSON format. Used for country polygons, names, and geographic coordinates.
- **[Natural Earth Vector Dataset](https://github.com/nvkelso/natural-earth-vector)** — Source repository for the geographic data.
- **[Earth Day Image]([https://github.com/vasturiano/three-globe/blob/master/example/img/earth-blue-marble.jpg](https://github.com/vasturiano/three-globe/blob/master/example/img/earth-day.jpg))** — Earth surface texture accessed through the Three-Globe library's example assets.

## Limitations

The application uses Natural Earth's 1:110 million scale country boundary dataset to reduce loading times and improve performance. Due to the reduced geographic resolution, some smaller countries, such as Liechtenstein and Singapore, are not represented in the current version. Country borders and coastlines are also simplified.

Future versions may incorporate higher-resolution geographic data to provide more complete country coverage.

## Development

Developed using Visual Studio Code and Live Server, with AI-assisted coding.

## Running Locally

Clone the repository and open `index.html` using a local web server, such as the Live Server extension for VS Code.
