
const API_KEY = 'a4b5c59683f8f13b62c7750bc4411e3b';
const BASE_URL = 'https://api.openweathermap.org/data/2.5';


let currentUnit = 'metric'; 
let isDarkMode = false;
let currentWeatherData = null;


const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const suggestionsList = document.getElementById('suggestions-list');
const locationBtn = document.getElementById('location-btn');
const unitToggle = document.getElementById('unit-toggle');
const themeToggle = document.getElementById('theme-toggle');
const loader = document.getElementById('loader');
const errorMessage = document.getElementById('error-message');
const weatherContent = document.getElementById('weather-content');
const bgAnimation = document.getElementById('bg-animation');


document.addEventListener('DOMContentLoaded', () => {
    
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        toggleTheme();
    }
    
  
    setInterval(updateDateTime, 1000);

  
    fetchWeatherByCity('London');
});


searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeatherByCity(city);
        if (suggestionsList) suggestionsList.classList.add('hidden');
    }
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city) {
            fetchWeatherByCity(city);
            if (suggestionsList) suggestionsList.classList.add('hidden');
        }
    }
});

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

const getSuggestions = debounce(async (query) => {
    if (!query) {
        if (suggestionsList) suggestionsList.classList.add('hidden');
        return;
    }
    
    if (API_KEY === 'YOUR_API_KEY_HERE') return;

    try {
        const res = await fetch(`${BASE_URL.replace('/data/2.5', '')}/geo/1.0/direct?q=${query}&limit=5&appid=${API_KEY}`);
        const data = await res.json();
        
        if (!suggestionsList) return;
        suggestionsList.innerHTML = '';
        
        if (data.length === 0) {
            suggestionsList.classList.add('hidden');
            return;
        }

        data.forEach(location => {
            const li = document.createElement('li');
            li.className = 'suggestion-item';
            const stateText = location.state ? `${location.state}, ` : '';
            li.innerHTML = `<i class="fa-solid fa-location-dot"></i> <span>${location.name}, ${stateText}${location.country}</span>`;
            
            li.addEventListener('click', (e) => {
                e.stopPropagation();
                cityInput.value = location.name;
                suggestionsList.classList.add('hidden');
                fetchWeatherByCoords(location.lat, location.lon, location.name);
            });
            
            suggestionsList.appendChild(li);
        });
        
        suggestionsList.classList.remove('hidden');
    } catch (error) {
        console.error("Error fetching suggestions:", error);
    }
}, 300);

cityInput.addEventListener('input', (e) => {
    getSuggestions(e.target.value.trim());
});

document.addEventListener('click', (e) => {
    if (suggestionsList && !cityInput.contains(e.target) && !suggestionsList.contains(e.target)) {
        suggestionsList.classList.add('hidden');
    }
});

locationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        showLoader();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
            },
            (error) => {
                showError("Location access denied or unavailable.");
            }
        );
    } else {
        showError("Geolocation is not supported by your browser.");
    }
});

unitToggle.addEventListener('click', () => {
    currentUnit = currentUnit === 'metric' ? 'imperial' : 'metric';
    unitToggle.textContent = currentUnit === 'metric' ? '°C' : '°F';
    
    
    document.querySelectorAll('.unit-type').forEach(el => {
        el.textContent = currentUnit === 'metric' ? 'C' : 'F';
    });
    
   
    if (currentWeatherData) {
        
        fetchWeatherByCoords(currentWeatherData.coord.lat, currentWeatherData.coord.lon, currentWeatherData.name);
    }
});

themeToggle.addEventListener('click', toggleTheme);


function toggleTheme() {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('theme-dark', isDarkMode);
    document.body.classList.toggle('theme-light', !isDarkMode);
    
    const icon = themeToggle.querySelector('i');
    if (isDarkMode) {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
    } else {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
    }
}

async function fetchWeatherByCity(city) {
    if (API_KEY === 'YOUR_API_KEY_HERE') {
        showError("Please set your OpenWeatherMap API key in script.js");
        return;
    }
    
    showLoader();
    try {
        const currentRes = await fetch(`${BASE_URL}/weather?q=${city}&units=${currentUnit}&appid=${API_KEY}`);
        if (!currentRes.ok) throw new Error('City not found');
        const currentData = await currentRes.json();
        
        const forecastRes = await fetch(`${BASE_URL}/forecast?q=${city}&units=${currentUnit}&appid=${API_KEY}`);
        const forecastData = await forecastRes.json();
        
        updateUI(currentData, forecastData);
    } catch (error) {
        showError(error.message);
    }
}

async function fetchWeatherByCoords(lat, lon, customName = null) {
    if (API_KEY === 'YOUR_API_KEY_HERE') {
        showError("Please set your OpenWeatherMap API key in script.js");
        return;
    }

    showLoader();
    try {
        const currentRes = await fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=${currentUnit}&appid=${API_KEY}`);
        if (!currentRes.ok) throw new Error('Location not found');
        const currentData = await currentRes.json();
        
        const forecastRes = await fetch(`${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=${currentUnit}&appid=${API_KEY}`);
        const forecastData = await forecastRes.json();
        
        if (customName) {
            currentData.name = customName;
        }
        
        updateUI(currentData, forecastData);
    } catch (error) {
        showError(error.message);
    }
}

function updateUI(currentData, forecastData) {
    currentWeatherData = currentData;
    hideLoader();
    hideError();
    weatherContent.classList.remove('hidden');
    
    
    animateValue("temp-value", parseFloat(document.getElementById("temp-value").innerText) || 0, Math.round(currentData.main.temp), 1000);
    
    document.getElementById('location-name').textContent = `${currentData.name}, ${currentData.sys.country}`;
    document.getElementById('weather-condition').textContent = currentData.weather[0].description;
    
    animateValue("feels-like", parseFloat(document.getElementById("feels-like").innerText) || 0, Math.round(currentData.main.feels_like), 1000);
    
    document.getElementById('humidity').textContent = `${currentData.main.humidity}%`;
    
    
    const windSpeedStr = currentUnit === 'metric' 
        ? `${currentData.wind.speed.toFixed(1)} m/s` 
        : `${currentData.wind.speed.toFixed(1)} mph`;
    document.getElementById('wind-speed').textContent = windSpeedStr;
    
    document.getElementById('pressure').textContent = `${currentData.main.pressure} hPa`;
    
    
    const iconCode = currentData.weather[0].icon;
    document.getElementById('weather-icon').src = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
    
    
    const timezoneOffset = currentData.timezone;
    document.getElementById('sunrise').textContent = formatUnixTime(currentData.sys.sunrise, timezoneOffset);
    document.getElementById('sunset').textContent = formatUnixTime(currentData.sys.sunset, timezoneOffset);
    
    updateBackground(currentData.weather[0].main.toLowerCase(), iconCode);
    updateForecast(forecastData);
    updateDateTime();
}

function updateForecast(forecastData) {
    const container = document.getElementById('forecast-container');
    container.innerHTML = '';
    
   
    const dailyData = forecastData.list.filter(item => item.dt_txt.includes('12:00:00'));
    
    
    let daysToUse = dailyData;
    if (dailyData.length < 5) {
        daysToUse = [];
        let curDay = -1;
        for (let item of forecastData.list) {
            let itemDay = new Date(item.dt * 1000).getDay();
            if (itemDay !== curDay) {
                daysToUse.push(item);
                curDay = itemDay;
            }
            if (daysToUse.length === 5) break;
        }
    }

    daysToUse.slice(0, 5).forEach((day) => {
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const iconSrc = `https://openweathermap.org/img/wn/${day.weather[0].icon}@2x.png`;
        const tempMax = Math.round(day.main.temp_max);
        const tempMin = Math.round(day.main.temp_min);
        
        const el = document.createElement('div');
        el.className = 'forecast-item';
        el.innerHTML = `
            <span class="day">${dayName}</span>
            <img src="${iconSrc}" alt="${day.weather[0].main}">
            <div class="temp-range">
                <span class="temp-max">${tempMax}°</span>
                <span class="temp-min">${tempMin}°</span>
            </div>
        `;
        container.appendChild(el);
    });
}

function updateBackground(condition, iconCode) {
    bgAnimation.className = 'bg-animation'; 
    bgAnimation.innerHTML = ''; 
    
    
    if (iconCode.includes('n')) {
        bgAnimation.classList.add('night-bg');
        createStars();
        return;
    }
    
    if (condition.includes('clear')) {
        bgAnimation.classList.add('sunny-bg');
        createSun();
    } else if (condition.includes('cloud')) {
        bgAnimation.classList.add('cloudy-bg');
        createClouds();
    } else if (condition.includes('rain') || condition.includes('drizzle') || condition.includes('thunderstorm')) {
        bgAnimation.classList.add('rainy-bg');
        createRain();
    } else {
        bgAnimation.classList.add('default-bg');
    }
}

function createRain() {
    const drops = 100;
    for (let i = 0; i < drops; i++) {
        const drop = document.createElement('div');
        drop.classList.add('raindrop');
        drop.style.left = `${Math.random() * 100}vw`;
        drop.style.animationDuration = `${0.5 + Math.random() * 0.5}s`;
        drop.style.animationDelay = `${Math.random() * 2}s`;
        bgAnimation.appendChild(drop);
    }
}

function createSun() {
    const sun = document.createElement('div');
    sun.classList.add('sun-glow');
    bgAnimation.appendChild(sun);
}

function createClouds() {
    const numClouds = 8;
    for (let i = 0; i < numClouds; i++) {
        const cloud = document.createElement('div');
        cloud.classList.add('cloud');
        const width = 100 + Math.random() * 200;
        cloud.style.width = `${width}px`;
        cloud.style.height = `${width / 3}px`;
        cloud.style.top = `${5 + Math.random() * 40}vh`; 
        cloud.style.animationDuration = `${20 + Math.random() * 30}s`;
        cloud.style.animationDelay = `${-(Math.random() * 30)}s`; 
        bgAnimation.appendChild(cloud);
    }
}

function createStars() {
    const stars = 150;
    for (let i = 0; i < stars; i++) {
        const star = document.createElement('div');
        star.classList.add('star');
        star.style.left = `${Math.random() * 100}vw`;
        star.style.top = `${Math.random() * 100}vh`;
        const size = Math.random() * 3;
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        star.style.animationDuration = `${1 + Math.random() * 3}s`;
        star.style.animationDelay = `${Math.random() * 3}s`;
        bgAnimation.appendChild(star);
    }
}

function showLoader() {
    loader.classList.remove('hidden');
    weatherContent.classList.add('hidden');
    errorMessage.classList.add('hidden');
}

function hideLoader() {
    loader.classList.add('hidden');
}

function showError(msg) {
    hideLoader();
    weatherContent.classList.add('hidden');
    errorMessage.classList.remove('hidden');
    document.getElementById('error-text').textContent = msg;
}

function hideError() {
    errorMessage.classList.add('hidden');
}


function formatUnixTime(unixTime, timezoneOffsetSeconds) {
    
    const d = new Date((unixTime + timezoneOffsetSeconds) * 1000);
    
    let hours = d.getUTCHours();
    const minutes = d.getUTCMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${hours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
}

function updateDateTime() {
    if (!currentWeatherData) return;
    
    
    const localTime = new Date().getTime();
    const localOffset = new Date().getTimezoneOffset() * 60000;
    const currentUnixTime = (localTime + localOffset) / 1000 + currentWeatherData.timezone;
    
    const d = new Date(currentUnixTime * 1000);
    
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    let dateString = d.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long' }) + ', ';
    dateString += formatUnixTime(currentUnixTime, 0); 
    
    const currentDateTimeEl = document.getElementById('current-date-time');
    if (currentDateTimeEl) {
        currentDateTimeEl.textContent = dateString;
    }
}


function animateValue(id, start, end, duration) {
    if (start === end) return;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
       
        const easeProgress = 1 - Math.pow(1 - progress, 4);
        const obj = document.getElementById(id);
        obj.innerHTML = Math.floor(easeProgress * (end - start) + start);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}
