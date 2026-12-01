#!/usr/bin/env node
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
let assertions = 0;
function check(value, label) { assert.ok(value, label); assertions++; }
function storage(initial) {
  const data = Object.fromEntries(Object.entries(initial).map(([key, value]) => [key, String(value)]));
  return { data, getItem: key => Object.hasOwn(data, key) ? data[key] : null,
    setItem: (key, value) => { data[key] = String(value); }, removeItem: key => { delete data[key]; } };
}
const valid = {
  current: { temperatureC: 12, humidity: 70, windKph: 18, icon: 9 },
  forecast: { minC: -5, maxC: 20, icon: 10, hours: 24 },
  condition: 'Clear', provider: 'openmeteo', location: {name:'Resolved city'}
};
function phone(overrides = {}, options = {}) {
  const memory = storage({ configWeatherProvider: 'openmeteo', configWeatherLatitude: 47.4979,
    configWeatherLongitude: 19.0402, configWeatherLocation: 'Budapest, Hungary', configWeatherMetric: 1,
    configWeatherLanguage: 'en', weatherLastDownload: 0, ...overrides });
  let sends = 0, gpsRequests = 0;
  const requests = [];
  const now = 1700000000;
  const context = {
    module: { exports: {} }, localStorage: memory,
    require: name => name === './vars' ? { BASE_SITE_URL: 'https://ninetime.example.invalid/pebble',
      WEATHER_MIN_FREQ: 900, LOCATION_MIN_FREQ: 480, getEpoch: () => now } : { sendDataToPebble: () => { sends++; } },
    navigator: { geolocation: { getCurrentPosition: (success, error) => {
      gpsRequests++; if (options.gpsFails) error({});
      else success({ coords: { latitude: 0, longitude: 0 } });
    } } },
    XMLHttpRequest: function () {
      this.open = (method, url) => { this.url = url; };
      this.send = () => {
        requests.push(this);
        this.finish = () => {
          if (options.networkError) return this.onerror();
          this.status = options.status || 200;
          this.responseText = options.body === undefined ? JSON.stringify(valid) : options.body;
          this.onload();
        };
        if (!options.deferred) this.finish();
      };
    }
  };
  vm.createContext(context); vm.runInContext(read('watchface/src/pkjs/weather.js'), context);
  return { memory, context, requests, run: force => context.module.exports.downloadWeather(force), sends: () => sends, gpsRequests: () => gpsRequests };
}
let test = phone(); test.run();
check(test.memory.getItem('weatherDownloaded') === '1', 'successful phone download');
check(test.memory.getItem('tempCurrent') === '12' && test.memory.getItem('tempMin') === '-5', 'Celsius values');
check(test.memory.getItem('weatherWindspeed') === '18', 'km/h values');
check(test.memory.getItem('weatherIconC') === '9' && test.memory.getItem('weatherIconF') === '10', 'current and forecast icons');
check(test.memory.getItem('weatherLocation') === 'Budapest', 'watch city label');
check(test.requests.length === 1 && test.sends() === 1, 'current and forecast use one request');
test.run(); check(test.requests.length === 1 && test.sends() === 2, 'phone cache');
test.run(true); check(test.requests.length === 2, 'settings refresh bypasses the phone weather cache');
check(!test.requests[0].url.includes('apikey') && !test.requests[0].url.includes('token'), 'keyless request URL');
test = phone({ configWeatherProvider: 'metno', configWeatherMetric: 0 }); test.run();
check(test.requests[0].url.includes('provider=metno'), 'second provider selection');
check(test.memory.getItem('tempCurrent') === '54' && test.memory.getItem('tempMin') === '23', 'Fahrenheit conversion');
check(test.memory.getItem('weatherWindspeed') === '11', 'mph conversion');
for (const provider of ['openmeteo','metno']) {
  test = phone({configWeatherProvider:provider,configWeatherLocation:''}); test.run();
  check(test.memory.getItem('weatherLocation') === 'Resolved city', 'GPS label uses resolved city for '+provider);
}
test = phone({configWeatherLocation:''}, {body:JSON.stringify({...valid,location:{}})}); test.run();
check(test.memory.getItem('weatherLocation') === 'Unknown location' && test.memory.getItem('weatherDownloaded') === '1', 'missing city does not break weather or expose coordinates as the label');
test = phone({ configWeatherProvider: 'retired-provider', configWeatherAPIKey: 'old-private-value',
  weatherLastURL: 'old-private-url', configWeatherLocationId: 'retired-id' }); test.run();
check(test.memory.getItem('configWeatherProvider') === 'openmeteo', 'legacy provider migration');
check(test.memory.getItem('configWeatherAPIKey') === null && test.memory.getItem('weatherLastURL') === null, 'legacy key and URL removed');
check(test.memory.getItem('configWeatherLocationId') === null, 'legacy provider city ID removed');
check(test.gpsRequests() === 1 && test.requests[0].url.includes('latitude=0.0000'), 'GPS migration and zero coordinates');
test = phone({ configWeatherLatitude: '', configWeatherLongitude: '', configWeatherLocation: '',
  locationLastPosJSON: JSON.stringify({ coords: { latitude: 10, longitude: 20 } }), locationLastDownload: 1699999000 }, { gpsFails: true }); test.run();
check(test.memory.getItem('weatherDownloaded') === '1' && test.requests[0].url.includes('latitude=10.0000'), 'cached location after GPS failure');
test = phone({ configWeatherMetric: 0, configWeatherLatitude: '', configWeatherLongitude: '', configWeatherLocation: '',
  locationLastPosJSON: JSON.stringify({ coords: { latitude: 10, longitude: 20 } }), locationLastDownload: 1699999999 }, { gpsFails: true });
test.run();
check(test.memory.getItem('tempCurrent') === '54' && test.gpsRequests() === 0, 'cached GPS supplies imperial weather');
test.memory.setItem('configWeatherMetric', 1);
test.run(true);
check(test.gpsRequests() === 1 && test.requests[1]?.url.includes('latitude=10.0000'), 'forced refresh attempts GPS and falls back to the last location');
check(test.memory.getItem('tempCurrent') === '12' && test.memory.getItem('tempMin') === '-5', 'saving metric units updates current and forecast temperatures after GPS failure');
test = phone({ configWeatherLatitude: '', configWeatherLongitude: '' }, { gpsFails: true }); test.run();
check(test.requests.length === 0 && test.memory.getItem('weatherDownloaded') === '2', 'GPS failure terminates without retries');
for (const options of [{ networkError: true }, { status: 503 }, { body: '{' }, { body: JSON.stringify({ error: 'Unavailable' }) },
  { body: JSON.stringify({ ...valid, current: { ...valid.current, temperatureC: null } }) }]) {
  test = phone({ tempCurrent: 7 }, options); test.run();
  check(test.memory.getItem('weatherDownloaded') === '2' && test.memory.getItem('tempCurrent') === '7' && test.sends() === 1, 'failed response preserves previous weather');
}
test = phone({}, { deferred: true }); test.run(); test.run();
check(test.requests.length === 1, 'concurrent requests coalesce');
test.requests[0].finish(); test.requests[0].ontimeout();
check(test.sends() === 1, 'completion delivered once');
test = phone({}, {deferred:true}); test.run();
test.memory.setItem('configWeatherProvider','metno'); test.run(true); test.requests[0].finish();
check(test.requests.length === 2 && test.requests[1].url.includes('provider=metno') && test.sends() === 0, 'saving during an active download queues the latest settings');
check(test.memory.getItem('tempCurrent') === null, 'the superseded response does not write weather into the new settings');
test.requests[1].finish(); check(test.sends() === 1, 'queued settings refresh completes once');

const browserMemory = storage({ 'weather-pmkey-pin-input': '12345', 'configWeatherAPIKey': 'obsolete' });
const browser = {
  settings: { weatherProvider: 1, weatherMetric: 0, customText: 'KEEP',
    weatherSettings: [{}, { apiKey: 'obsolete', cityId: 'old', cityName: 'Old city', refreshTime: 5, language: 3 }] },
  languages: [['en'], ['fr'], ['de'], ['hu']], localStorage: browserMemory
};
vm.createContext(browser); vm.runInContext(read('web/public/pebble/ninetime/js/weather.js'), browser);
browser.normalizeWeatherSettings();
check(browser.settings.weatherProvider === 0 && browser.settings.weatherSchemaVersion === 2, 'browser provider schema migration');
check(browser.settings.weatherSettings.length === 2 && browser.settings.weatherMetric === 0 && browser.settings.customText === 'KEEP', 'unrelated settings preserved');
check(!JSON.stringify(browser.settings).includes('apiKey') && !JSON.stringify(browser.settings).includes('cityId'), 'browser legacy credentials removed');
check(browser.settings.weatherSettings[0].refreshTime === 30 && browser.settings.weatherSettings[0].language === 'hu', 'refresh and language migration');
check(browser.settings.weatherSettings[0].cityName === '' && browserMemory.getItem('weather-pmkey-pin-input') === null, 'obsolete city and PIN removed');
browser.settings.weatherProvider = 1;
browser.settings.weatherSettings[1].latitude = 0; browser.settings.weatherSettings[1].longitude = 0;
browser.settings.weatherSettings[1].cityName = 'Equator'; browser.normalizeWeatherSettings();
check(browser.settings.weatherProvider === 1 && browser.settings.weatherSettings[1].cityName === 'Equator', 'new provider and fixed location survive normalization');
const before = JSON.stringify(browser.settings); browser.normalizeWeatherSettings();
check(JSON.stringify(browser.settings) === before, 'migration is idempotent');

function configuratorPayload(version) {
  const settings = JSON.parse(JSON.stringify(browser.settings));
  settings.infoType = 0; settings.info = [{urlOK:'https://example.test/info',usePos:0,data:'',language:0}];
  settings.customText = 'TEST'; settings.dayNames = []; settings.monthNames = [];
  const page = { settings, CONFIG_VERSION:version, weatherProviders:['openmeteo','metno'],
    document:{location:'',getElementById:()=>({checked:false})}, model:'pebble_time',return_to:'pebblejs://close#',
    saveData:()=>{}, normalizeWeatherSettings:()=>{}, buildIntStr:()=>'', customTextEnabled:()=>false,
    dateNameEnabled:()=>false, weatherConditionTextEnabled:()=>true, infoEnabled:()=>false,
    weatherEnabled:()=>true, weatherForecastEnabled:()=>true, weatherLocationEnabled:()=>true,
    languages:[['en']] };
  page.getInfoSettings=()=>settings.info[settings.infoType];
  vm.createContext(page); vm.runInContext(read('web/public/pebble/ninetime/js/send.js'),page);
  page.buildIntStr=()=>''; page.sendData();
  return JSON.parse(decodeURIComponent(page.document.location.split('#')[1]));
}
const legacyOptions = configuratorPayload(1.92);
check(!('configWeatherProvider' in legacyOptions) && legacyOptions.configWeatherMetric === 0, '1.xx companion receives the selected units and retains its existing weather routing');
check(configuratorPayload(2).configWeatherProvider === 'metno', '2.00 companion receives the new provider');
check(configuratorPayload(2).fetchWeatherNow === 1 && configuratorPayload(1.92).fetchWeatherNow === 1, 'every settings submission requests weather, including legacy companions');

const unitsPage = vm.createContext({
  CONFIG_VERSION: 2.04, PBL_HEALTH: 1, PBL_COLOR: 1, PBL_HR: 1, h24: 1, gadgetbridge: 0,
  platform: 'emery', model: 'qemu_platform_emery', return_to: 'pebblejs://close#',
  NINETIME_BASE_URL: 'https://ninetime.example.invalid/pebble', localStorage: storage({}),
  document: { location: '' }, reDraw: () => {}, saveData: () => {},
});
for (const name of ['languages', 'info', 'weather', 'const', 'js', 'send']) {
  vm.runInContext(read('web/public/pebble/ninetime/js/' + name + '.js'), unitsPage);
}
unitsPage.settings.horizontalPositions[0] = unitsPage.STATUS_H_WEATHER_C;
unitsPage.settings.weatherMetric = '1';
for (const [units, temperature] of [[1, '12'], [0, '54'], [1, '12']]) {
  unitsPage.change({ id: 'weather-units-0', value: String(units) });
  unitsPage.sendData();
  const options = JSON.parse(decodeURIComponent(unitsPage.document.location.split('#')[1]));
  check(options.configWeatherMetric === units &&
    options.configIntText.charCodeAt(unitsPage.tempMetricIndex - unitsPage.intStorageStartIndex) === 40 + units,
  'configurator sends the same numeric units to both the phone and watch');
  const weather = phone({ configWeatherMetric: options.configWeatherMetric });
  weather.run(true);
  check(weather.memory.getItem('tempCurrent') === temperature, 'saved units select the displayed temperature value');
}

vm.runInContext(read('web/public/pebble/ninetime/js/loadsave.js'), unitsPage);
const originalProfile = JSON.parse(unitsPage.defaultSettings);
originalProfile.verticalBg = '32';
delete originalProfile.facetype4.font;
originalProfile.horizontalPositions = [unitsPage.STATUS_H_NONE, unitsPage.STATUS_H_INFO, unitsPage.STATUS_H_WEATHER_CITY];
unitsPage.applyProfile(JSON.stringify(originalProfile));
const packed = unitsPage.buildIntStr();
check(packed.charCodeAt(unitsPage.bgVertIndex - unitsPage.intStorageStartIndex) === 76 && !packed.includes('\0'),
  'partial profiles restore missing fields and serialize numeric strings correctly');
check(!unitsPage.infoEnabled() && !unitsPage.weatherEnabled() && !unitsPage.weatherLocationEnabled(),
  'disabled secondary rows do not activate info or weather settings');
unitsPage.settings.horizontal2Show = 1;
check(unitsPage.infoEnabled() && unitsPage.weatherLocationEnabled(), 'enabled second and third rows contribute to refresh settings');
unitsPage.settings.horizontalPositions[1] = unitsPage.STATUS_H_NONE;
check(!unitsPage.weatherLocationEnabled(), 'the third row is inactive when the second row has no content');
unitsPage.getInfoSettings().urlOK = '';
check(unitsPage.buildIntStr().charCodeAt(unitsPage.infoDownloadFreqIndex - unitsPage.intStorageStartIndex) === 40,
  'clearing a script address disables the watch’s periodic info requests');

function saveSettings(options = {}, fail = false) {
  const handlers = {}, calls = [], messages = [];
  const memory = storage({weatherLastDownload:1699999999,locationLastDownload:1699999999,
    configIntText:'previous',configWeatherMetric:0});
  const page = {localStorage:memory,setTimeout:fn=>fn(),console:{log:()=>{}},
    require:name=>name==='./weather'?{downloadWeather:force=>calls.push(['weather',force])}:
      name==='./info'?{downloadInfo:()=>calls.push(['info']),cancelDownload:()=>{}}:
      {PKIT_WEATHER:2,PKIT_INFO:3,PKIT_WEATHER_INFO:4,PKIT_INIT:5},
    Pebble:{addEventListener:(name,fn)=>{handlers[name]=fn;},sendAppMessage:(message,success,error)=>{
      messages.push(message);
      if (fail) error(); else success();
    }}};
  vm.createContext(page);vm.runInContext(read('watchface/src/pkjs/index.js'),page);
  handlers.webviewclosed({response:encodeURIComponent(JSON.stringify({configIntText:'test',...options}))});
  return {calls,memory,handlers,messages};
}
let saved = saveSettings({fetchWeatherNow:0});
check(saved.calls.length === 1 && saved.calls[0][0] === 'weather' && saved.calls[0][1] === true, 'phone refreshes after a save even when an old page sends an unchecked flag');
check(saved.memory.getItem('locationLastDownload') === '1699999999', 'saving does not discard the fallback GPS timestamp');
saved = saveSettings({fetchInfoNow:0,configInfoEnabled:1,configInfoURL:'https://example.test/info'});
check(saved.calls.length === 2 && saved.calls[1][0] === 'info', 'settings save can refresh weather and info together');
check(saveSettings({configInfoEnabled:0,configInfoURL:'https://example.test/info'}).calls.length === 1, 'inactive info widget does not fetch');
const failedSave = saveSettings({configWeatherMetric:1},true);
check(failedSave.calls.length === 0 && failedSave.memory.getItem('configWeatherMetric') === '0' &&
  failedSave.memory.getItem('configIntText') === 'previous', 'failed settings transfer leaves the prior phone settings active');
saved=saveSettings();saved.calls.length=0;saved.handlers.webviewclosed({response:''});
check(saved.calls.length === 0, 'closing settings without saving does not refresh');
saved.handlers.webviewclosed({response:'not a configuration %'});
check(saved.calls.length === 0 && saved.messages.length === 1, 'invalid settings responses are ignored');
saved.handlers.webviewclosed({response:JSON.stringify({configIntText:'new',configTextStringEnabled:1,configTextString:'100% ready'})});
check(saved.messages[1][201] === '100% ready', 'already-decoded settings preserve literal percent signs');
saved.handlers.appmessage({payload:{TYPE:3,STEPS:0,HRBPM:82,HRBPM_MIN:74,HEALTH_LASTDATA:100}});
check(saved.memory.getItem('lastRequestType') === '4' && saved.calls.at(-1)[0] === 'info',
  'an info request arriving during a weather refresh adds info without losing weather');
check(saved.memory.getItem('pebbleHrbpm') === '82' && saved.memory.getItem('pebbleLastData') === '100',
  'zero steps do not discard available heart-rate data');

const pkg = JSON.parse(read('watchface/package.json'));
check(read('web/public/pebble/ninetime/version.txt').trim() === '2.04', 'watchface releases use the 2.04 configurator protocol');
check(/CONFIG_VERSION_MAJOR 2/.test(read('watchface/src/c/const.h')) && /CONFIG_VERSION_MINOR 4/.test(read('watchface/src/c/const.h')), 'watch configuration version');
check(pkg.pebble.targetPlatforms.includes('emery'), 'Pebble Time 2 has a native target');
console.log('Weather JavaScript tests passed: ' + assertions + ' assertions; no external service contacted.');
