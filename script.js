// Find the globe container and the message shown while country data loads.
const globeElement = document.getElementById("globe");
const statusElement = document.getElementById("globe-status");

// Create the globe inside its container and set its size and Earth texture.
const globe = Globe()(globeElement)
    .width(globeElement.clientWidth)
    .height(globeElement.clientHeight)
    .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg")
    .htmlElementsData([])
    .htmlLat(label => label.lat)
    .htmlLng(label => label.lng)
    .htmlAltitude(0.03)
    .htmlElement(label => {
        const element = document.createElement("div");
        element.className = "country-name-label";
        element.textContent = label.name;
        return element;
    });

// Keep track of which country was clicked so it can be highlighted.
let selectedCountry = null;
// Initialize the country list and target country for the quiz.
let countryList = [];
let targetCountry = null;
let acceptingAnswers = false;
let attempts = 0;
let revealedCountry = null;
let deferredCountry = null;
let selectedRegion = "all";
let nextQuestionTimeout = null;
let score = 0;
let wrongCountryLabel = null;

const questionElement = document.getElementById("question");
const regionSelectElement = document.getElementById("region-select");
const restartButton = document.getElementById("restart-quiz");
const showCountryNameElement = document.getElementById("show-country-name");
const scoreElement = document.getElementById("score");
const maxScoreElement = document.getElementById("max-score");
const countriesLeftElement = document.getElementById("countries-left");
const correctCountries = new Set();

function updateWrongCountryLabel() {
    globe.htmlElementsData(
        showCountryNameElement.checked && wrongCountryLabel
            ? [wrongCountryLabel]
            : []
    );
}

showCountryNameElement.addEventListener("change", updateWrongCountryLabel);

// Use the original low-detail country layer; it omits very small countries.
Promise.all([
    fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson"),
    fetch("french-guiana.geojson")
])
    .then(responses => {
        const [countriesResponse, frenchGuianaResponse] = responses;
        if (!countriesResponse.ok) {
            throw new Error(`Country data request failed: ${countriesResponse.status}`);
        }
        if (!frenchGuianaResponse.ok) {
            throw new Error(`French Guiana data request failed: ${frenchGuianaResponse.status}`);
        }
        return Promise.all([
            countriesResponse.json(),
            frenchGuianaResponse.json()
        ]);
    })
    .then(([countries, frenchGuiana]) => {
        function getPolygonBounds(rings) {
            const bounds = {
                minLng: Infinity,
                maxLng: -Infinity,
                minLat: Infinity,
                maxLat: -Infinity
            };

            rings.forEach(ring => {
                ring.forEach(([lng, lat]) => {
                    bounds.minLng = Math.min(bounds.minLng, lng);
                    bounds.maxLng = Math.max(bounds.maxLng, lng);
                    bounds.minLat = Math.min(bounds.minLat, lat);
                    bounds.maxLat = Math.max(bounds.maxLat, lat);
                });
            });

            return bounds;
        }

        const frenchGuianaFeature = frenchGuiana.features[0];
        const frenchGuianaBounds = getPolygonBounds(
            frenchGuianaFeature.geometry.coordinates
        );
        const franceFeature = countries.features.find(country =>
            country.properties.NAME === "France"
        );
        if (!franceFeature || franceFeature.geometry.type !== "MultiPolygon") {
            throw new Error("France country data is missing its expected multipolygon.");
        }

        // France includes French Guiana; remove that overlapping piece before adding it separately.
        franceFeature.geometry.coordinates = franceFeature.geometry.coordinates.filter(polygon => {
            const bounds = getPolygonBounds(polygon);
            return bounds.maxLng < frenchGuianaBounds.minLng
                || bounds.minLng > frenchGuianaBounds.maxLng
                || bounds.maxLat < frenchGuianaBounds.minLat
                || bounds.minLat > frenchGuianaBounds.maxLat;
        });

        // Keep French Guiana as an extra target; Antarctica stays in All Regions.
        countryList = countries.features.concat(frenchGuiana.features);

        // Use the country shapes to draw green, outlined regions on the globe.
        globe
            .polygonsData(countryList)
            .polygonCapColor(country => {
                if (correctCountries.has(country)) {
                    return "limegreen";
                }

                if (country === revealedCountry) {
                    return "orange";
                }

                if (country === selectedCountry) {
                    return "red";
                }

                return "rgba(100, 180, 100, 0.25)";
            })
            .polygonSideColor(() => "transparent")
            .polygonStrokeColor(() => "white")
            // Raise the shapes slightly so they sit visibly above the globe.
            .polygonAltitude(0.01)
            .onPolygonClick((country, event, coordinates) => {
                if (!acceptingAnswers || correctCountries.has(country)) {
                    return;
                }

                selectedCountry = country;

                if (country === targetCountry) {
                    score++;
                    correctCountries.add(country);
                    questionElement.textContent = "Correct!";
                    wrongCountryLabel = null;
                    updateWrongCountryLabel();

                    acceptingAnswers = false;
                    clearTimeout(nextQuestionTimeout);
                    nextQuestionTimeout = setTimeout(nextQuestion, 1000);

                } else {
                    score--;
                    attempts++;
                    wrongCountryLabel = {
                        lat: coordinates.lat,
                        lng: coordinates.lng,
                        name: country.properties.NAME
                    };
                    updateWrongCountryLabel();

                    if (attempts >= 3) {
                        revealedCountry = targetCountry;
                        deferredCountry = targetCountry;
                        acceptingAnswers = false;

                        questionElement.textContent = "This is "
                            + targetCountry.properties.NAME;

                        // Center the globe on the revealed country without changing zoom.
                        const currentAltitude = globe.pointOfView().altitude;
                        globe.pointOfView({
                            lat: targetCountry.properties.LABEL_Y,
                            lng: targetCountry.properties.LABEL_X,
                            altitude: currentAltitude
                        }, 1500);

                        clearTimeout(nextQuestionTimeout);
                        nextQuestionTimeout = setTimeout(nextQuestion, 3000);

                    } else {
                        questionElement.textContent = "Find "
                            + targetCountry.properties.NAME
                            + " (" + (3 - attempts) + " attempts remaining)";
                   }
                }

                updateQuizStats();
                globe.polygonCapColor(globe.polygonCapColor());
            });
        // Hide the loading message once the country shapes are ready.
        statusElement.remove();

        function getRegionCountries() {
            return selectedRegion === "all"
                ? countryList
                : countryList.filter(country =>
                    country.properties.CONTINENT === selectedRegion
                );
        }

        function updateQuizStats() {
            const regionCountries = getRegionCountries();
            const countriesLeft = regionCountries.filter(country =>
                !correctCountries.has(country)
            ).length;

            scoreElement.textContent = score;
            maxScoreElement.textContent = regionCountries.length;
            countriesLeftElement.textContent = countriesLeft;
        }

        function nextQuestion() {
            selectedCountry = null;
            revealedCountry = null;
            wrongCountryLabel = null;
            updateWrongCountryLabel();
            attempts = 0;
            acceptingAnswers = false;

            const remainingCountries = getRegionCountries().filter(country =>
                !correctCountries.has(country)
            );
            const questionCandidates = deferredCountry && remainingCountries.length > 1
                ? remainingCountries.filter(country => country !== deferredCountry)
                : remainingCountries;
            deferredCountry = null;

            updateQuizStats();
            if (questionCandidates.length === 0) {
                targetCountry = null;
                questionElement.textContent = "Quiz complete!";
                return;
            }
            const randomIndex = Math.floor(Math.random() * questionCandidates.length);
            targetCountry = questionCandidates[randomIndex];
            acceptingAnswers = true;
            questionElement.textContent = "Find " + targetCountry.properties.NAME;
            globe.polygonCapColor(globe.polygonCapColor());
        }

        function restartQuiz() {
            clearTimeout(nextQuestionTimeout);
            score = 0;
            deferredCountry = null;
            correctCountries.clear();
            nextQuestion();
        }

        regionSelectElement.addEventListener("change", () => {
            selectedRegion = regionSelectElement.value;
            restartQuiz();
        });
        restartButton.addEventListener("click", restartQuiz);

        nextQuestion();
    })
    .catch(error => {
        // Show a helpful message in the page and details in the browser console.
        statusElement.textContent = "Country boundaries could not be loaded. Check your internet connection and reload.";
        console.error("Could not load country boundaries:", error);
    });

// Resize the globe whenever the browser window changes size.
window.addEventListener("resize", () => {
    globe
        .width(globeElement.clientWidth)
        .height(globeElement.clientHeight);
});