var weather = require('./weather');
var info = require('./info');
var vars = require('./vars');
var activeRefreshType = 0;


function initStorage(force){
  // persistent variables for JS
  if(force || localStorage.getItem('lastRequestType') === null) localStorage.setItem('lastRequestType','0');
  if(force || localStorage.getItem('weatherDownloaded') === null) localStorage.setItem('weatherDownloaded','0'); //0: download not finished, 1: download succesfully, 2: download error
  if(force || localStorage.getItem('infoDownloaded') === null) localStorage.setItem('infoDownloaded','0'); //0: download not finished, 1: download succesfully, 2: download error
  if(force || localStorage.getItem('weatherLastDownload') === null) localStorage.setItem('weatherLastDownload','0'); // current weather minimum sync 15 minutes
  if(force || localStorage.getItem('locationLastDownload') === null) localStorage.setItem('locationLastDownload','0'); // forecast need to download every 3 hours
  if(force || localStorage.getItem('locationLastPosJSON') === null) localStorage.setItem('locationLastPosJSON',''); // forecast need to download every 3 hours
    
  // variables for weather send to pebble
  if(force || localStorage.getItem('weatherLocation') === null) localStorage.setItem('weatherLocation',"Unknown City"); //city name
  if(force || localStorage.getItem('tempCurrent') === null) localStorage.setItem('tempCurrent',999);
  if(force || localStorage.getItem('humCurrent') === null) localStorage.setItem('humCurrent',999);
  if(force || localStorage.getItem('tempMin') === null) localStorage.setItem('tempMin',-99);
  if(force || localStorage.getItem('tempMax') === null) localStorage.setItem('tempMax',99);
  if(force || localStorage.getItem('weatherIconC') === null) localStorage.setItem('weatherIconC',0);
  if(force || localStorage.getItem('weatherIconF') === null) localStorage.setItem('weatherIconF',1);
  if(force || localStorage.getItem('weatherWindspeed') === null) localStorage.setItem('weatherWindspeed',88);

  // variable for infotext send to pebble
  if(force || localStorage.getItem('infoText') === null) localStorage.setItem('infoText',"INFOTEXT");
  if(force || localStorage.getItem('infoTitle') === null) localStorage.setItem('infoTitle',"");
  if(force || localStorage.getItem('infoBody') === null) localStorage.setItem('infoBody',"");
  
  // configs send to pebble
  if(force || localStorage.getItem('configIntText') === null) localStorage.setItem('configIntText',""); //value_appConfigInt values (int=char-32, cahr < 127!!!!)
  if(force || localStorage.getItem('configTextString') === null) localStorage.setItem('configTextString',"PEBBLE"); //UTF8!!!!
  if(force || localStorage.getItem('configTextStringEnabled') === null) localStorage.setItem('configTextStringEnabled',"0"); 
  if(force || localStorage.getItem('configMonthnames') === null) localStorage.setItem('configMonthnames',"JAN,FEB,MÁR,ÁPR,MÁJ,JÚN,JÚL,AUG,SZE,OKT,NOV,DEC"); //UTF8!!!!
  if(force || localStorage.getItem('configDaynames') === null) localStorage.setItem('configDaynames',"VAS,HÉT,KED,SZE,CSÜ,PÉN,SZO"); //UTF8!!!!

  // configs from phone config page, use only in JS
  if(force || localStorage.getItem('configWeatherProvider') === null) localStorage.setItem('configWeatherProvider','openmeteo');
  if(force || localStorage.getItem('configWeatherLocation') === null) localStorage.setItem('configWeatherLocation',""); // "":by config, city name
  if(force || localStorage.getItem('configWeatherLatitude') === null) localStorage.setItem('configWeatherLatitude','');
  if(force || localStorage.getItem('configWeatherLongitude') === null) localStorage.setItem('configWeatherLongitude','');
  
  if(force || localStorage.getItem('configWeatherLanguage') === null) localStorage.setItem('configWeatherLanguage',""); // "":by config, weather condition language
  if(force || localStorage.getItem('configWeatherMetric') === null) localStorage.setItem('configWeatherMetric',"1"); // 1: metric, 0: imperial
  if(force || localStorage.getItem('configForecastEnabled') === null) localStorage.setItem('configForecastEnabled',"1"); 
  if(force || localStorage.getItem('configWeatherLocationEnabled') === null) localStorage.setItem('configWeatherLocationEnabled',"1"); 
  if(force || localStorage.getItem('configInfoURL') === null) localStorage.setItem('configInfoURL',vars.BASE_SITE_URL + '/info-example.php'); // New installations only; existing script URLs are kept.
  if(force || localStorage.getItem('configInfoUsePos') === null) localStorage.setItem('configInfoUsePos',"0"); // send position only when enabled
  if(force || localStorage.getItem('configInfoData') === null) localStorage.setItem('configInfoData',""); // send some data (eg,token) to info url by POST JSON (future use)
  if(force || localStorage.getItem('configInfoLanguage') === null) localStorage.setItem('configInfoLanguage',"en"); // language for info script
  
  // data coming from pebble
  if(force || localStorage.getItem('pebbleBatt') === null) localStorage.setItem('pebbleBatt',"-1"); // pebble battery percent
  if(force || localStorage.getItem('pebbleSteps') === null) localStorage.setItem('pebbleSteps',"0"); // steps from last info request
  if(force || localStorage.getItem('pebbleHrbpm') === null) localStorage.setItem('pebbleHrbpm',"0"); // average heart rate in bpm from last info request
  if(force || localStorage.getItem('pebbleHrbpmMin') === null) localStorage.setItem('pebbleHrbpmMin',"0"); // min heart rate in bpm from last info request
  if(force || localStorage.getItem('pebbleHrbpmMax') === null) localStorage.setItem('pebbleHrbpmMax',"0"); // max heart rate in bpm from last info request
  if(force || localStorage.getItem('pebbleLastData') === null) localStorage.setItem('pebbleLastData',"0"); // health data from this time to now
  if(force || localStorage.getItem('pebbleH24') === null) localStorage.setItem('pebbleH24',"2"); // Pebble watch is in 24h mode //2 mean no info
  
  // data sending to config page
  if(force || localStorage.getItem('watchinfoToken') === null) localStorage.setItem('watchinfoToken',""); 
  if(force || localStorage.getItem('watchinfoPlatform') === null) localStorage.setItem('watchinfoPlatform',"unknown"); 
  if(force || localStorage.getItem('watchinfoModel') === null) localStorage.setItem('watchinfoModel',"unknown"); 
  
  weather.migrateSettings();
}


// Listen for when the watchface is opened
Pebble.addEventListener('ready',
  function(e) {

    initStorage();
  }
);

// Listen for incoming messages
// when one is received, we simply assume that it is a request for new weather data
Pebble.addEventListener('appmessage',
  function(msg) {

    
    // in the case of recieving this, we assume the watch does, in fact, need weather data
    //window.localStorage.setItem('disable_weather', 'no');
    //weather.updateWeather();
    //var type=msg.payload[0]*1;
    var type=msg.payload.TYPE*1;
    var batt=msg.payload.BATTERY*1;
    var h24=msg.payload.H24*1;
    localStorage.setItem('pebbleBatt',batt);
    localStorage.setItem('pebbleSteps', Number(msg.payload.STEPS) || 0);
    localStorage.setItem('pebbleHrbpm', Number(msg.payload.HRBPM) || 0);
    localStorage.setItem('pebbleHrbpmMin', Number(msg.payload.HRBPM_MIN) || 0);
    localStorage.setItem('pebbleHrbpmMax', Number(msg.payload.HRBPM_MAX) || 0);
    localStorage.setItem('pebbleLastData', Number(msg.payload.HEALTH_LASTDATA) || 0);
    localStorage.setItem('pebbleH24',h24);
    if(type == vars.PKIT_WEATHER || type == vars.PKIT_INFO || type == vars.PKIT_WEATHER_INFO){
      refreshRequestedData(type);
    }
    else if(type == vars.PKIT_INIT){

      //showConfiguration();
    }
    else void 0;
  }
);

function refreshRequestedData(type) {
  var pending = activeRefreshType &&
    (localStorage.getItem('weatherDownloaded') === '0' || localStorage.getItem('infoDownloaded') === '0');
  if (pending && (activeRefreshType === type || activeRefreshType === vars.PKIT_WEATHER_INFO)) return;

  var loadWeather = type !== vars.PKIT_INFO;
  var loadInfo = type !== vars.PKIT_WEATHER;
  if (pending) {
    loadWeather = activeRefreshType === vars.PKIT_INFO;
    loadInfo = activeRefreshType === vars.PKIT_WEATHER;
    type = vars.PKIT_WEATHER_INFO;
  }
  activeRefreshType = type;
  localStorage.setItem('lastRequestType', type);
  if (loadWeather || !pending) localStorage.setItem('weatherDownloaded', loadWeather ? '0' : '1');
  if (loadInfo || !pending) localStorage.setItem('infoDownloaded', loadInfo ? '0' : '1');
  if (loadWeather) weather.downloadWeather();
  if (loadInfo) info.downloadInfo();
}

function showConfiguration(){
  /*var timeout=5;
  var starttime=vars.getEpoch();
  var acttime=starttime;
  while(localStorage.getItem('pebbleH24') == '2' && (starttime+timeout) >= acttime) {
    acttime=vars.getEpoch();
  }
  */
  var configurl=vars.BASE_CONFIG_URL;
  var watch;
  var token;
  if(Pebble.getActiveWatchInfo) {
    try {
      watch = Pebble.getActiveWatchInfo();
    } catch(err) {
      watch = {
        platform: "basalt",
        model: "unknown"
      };
    }
  } else {
    watch = {
      platform: "aplite",
      model: "unknown"
    };
  }
  
  if(Pebble.getWatchToken) {
    try {
      token = Pebble.getWatchToken();
    } catch(err) {
      token = "";
    }
  } else {
    token="";
  }
  
  localStorage.setItem('watchinfoToken',token); 
  localStorage.setItem('watchinfoPlatform',watch.platform); 
  localStorage.setItem('watchinfoModel',watch.model); 

  // The current hosted configurator serves round controls under chalk.
  var configurationPlatform = watch.platform === 'gabbro' ? 'chalk' : watch.platform;
  
  Pebble.openURL(configurl+"?"+vars.getEpoch()+
                           "&token="+localStorage.getItem('watchinfoToken')+
                           "&platform="+configurationPlatform+
                           "&model="+localStorage.getItem('watchinfoModel')+
                           "&batt="+localStorage.getItem('pebbleBatt')+
                           "&h24="+localStorage.getItem('pebbleH24')+
                           "&CONFIG_VERSION="+vars.CONFIG_VERSION+
                           "&d0="+localStorage.getItem('weatherLastDownload')+
                           "&d1="+encodeURIComponent(localStorage.getItem('weatherLocation'))+
                           "&d2="+localStorage.getItem('tempCurrent')+
                           "&d3="+localStorage.getItem('humCurrent')+
                           "&d4="+localStorage.getItem('tempMin')+
                           "&d5="+localStorage.getItem('tempMax')+
                           "&d6="+localStorage.getItem('weatherIconC')+
                           "&d7="+localStorage.getItem('weatherIconF')+
                           "&d8="+localStorage.getItem('weatherWindspeed')+
                           "&d9="+encodeURIComponent(localStorage.getItem('infoText'))+
                           "&da="+encodeURIComponent(localStorage.getItem('configTextString'))+
                           "&db="+localStorage.getItem('pebbleLastData')+
                           "&dc="+localStorage.getItem('pebbleSteps')+
                           "&dd="+localStorage.getItem('pebbleHrbpm')+
                           "&de="+localStorage.getItem('pebbleHrbpmMin')+
                           "&df="+localStorage.getItem('pebbleHrbpmMax')
                            );  
}

Pebble.addEventListener('showConfiguration', function(e) {
  //Pebble.openURL("javascript:document.write('Loading...')");
  
  
  showConfiguration();
});

Pebble.addEventListener('webviewclosed', function (event) {
  var response = event.response;
  if (typeof response !== 'string' || !response) return;

  var config;
  try {
    config = JSON.parse(response.trim().charAt(0) === '{' ? response : decodeURIComponent(response));
  } catch (error) {
    return;
  }
  if (!config || typeof config.configIntText !== 'string' || !config.configIntText) return;

  var keys = [
    'configIntText', 'configTextString', 'configMonthnames', 'configDaynames',
    'configWeatherProvider', 'configWeatherLocation', 'configWeatherLatitude', 'configWeatherLongitude',
    'configWeatherLanguage', 'configWeatherMetric', 'configForecastEnabled', 'configWeatherLocationEnabled',
    'configInfoURL', 'configInfoUsePos', 'configInfoData', 'configInfoLanguage', 'configTextStringEnabled'
  ];
  var updates = {};
  keys.forEach(function (key) {
    if (Object.prototype.hasOwnProperty.call(config, key)) {
      updates[key] = config[key] === null ? '' : config[key];
    }
  });

  function value(key) {
    return Object.prototype.hasOwnProperty.call(updates, key) ? updates[key] : localStorage.getItem(key);
  }

  var message = {200: updates.configIntText};
  if (String(value('configTextStringEnabled')) === '1') message[201] = value('configTextString');
  if (value('configMonthnames')) message[202] = value('configMonthnames');
  if (value('configDaynames')) message[203] = value('configDaynames');

  Pebble.sendAppMessage(message, function () {
    // The phone and watch should use the same settings, even if a transfer fails.
    keys.forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(updates, key)) localStorage.setItem(key, updates[key]);
    });

    var infoSelected = config.configInfoEnabled !== 0 && config.configInfoEnabled !== false && config.configInfoEnabled !== '0';
    var withInfo = infoSelected && !!value('configInfoURL');
    activeRefreshType = withInfo ? vars.PKIT_WEATHER_INFO : vars.PKIT_WEATHER;
    localStorage.setItem('lastRequestType', activeRefreshType);
    localStorage.setItem('weatherDownloaded', '0');
    localStorage.setItem('infoDownloaded', withInfo ? '0' : '1');
    if (!withInfo) info.cancelDownload();
    weather.downloadWeather(true);
    if (withInfo) info.downloadInfo();
  }, function () {});
});
