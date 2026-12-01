var vars = require('./vars');
var send = require('./send');
var latestRequest = 0;

function complete(request, data) {
  if (request !== latestRequest) return;
  if (data) localStorage.setItem('infoText', data.info === undefined ? '' : data.info);
  localStorage.setItem('infoDownloaded', data ? '1' : '2');
  send.sendDataToPebble();
}

function getLocation(request, url) {
  var cached = localStorage.getItem('locationLastPosJSON');
  var age = vars.getEpoch() - Number(localStorage.getItem('locationLastDownload'));
  if (cached && age < vars.LOCATION_MIN_FREQ) return getInfo(request, url, cached);

  function fallback() {
    if (cached && age < 86400) getInfo(request, url, cached);
    else complete(request, null);
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) return fallback();
  try {
    navigator.geolocation.getCurrentPosition(function (position) {
      if (request !== latestRequest) return;
      if (!position || !position.coords) return fallback();
      var location = JSON.stringify(vars.locationdatafix(position));
      localStorage.setItem('locationLastPosJSON', location);
      localStorage.setItem('locationLastDownload', vars.getEpoch());
      getInfo(request, url, location);
    }, fallback, {timeout: 15000, maximumAge: 60000});
  } catch (error) {
    fallback();
  }
}

function getInfo(request, url, position) {
  if (request !== latestRequest) return;
  var postdata = {
    watchtoken: localStorage.getItem('watchinfoToken'),
    platform: localStorage.getItem('watchinfoPlatform'),
    model: localStorage.getItem('watchinfoModel'),
    lang: localStorage.getItem('configInfoLanguage'),
    battery: localStorage.getItem('pebbleBatt'),
    steps: localStorage.getItem('pebbleSteps'),
    hrbpm_avg: localStorage.getItem('pebbleHrbpm'),
    hrbpm_min: localStorage.getItem('pebbleHrbpmMin'),
    hrbpm_max: localStorage.getItem('pebbleHrbpmMax'),
    from_time: localStorage.getItem('pebbleLastData'),
    h24: localStorage.getItem('pebbleH24'),
    data: localStorage.getItem('configInfoData'),
    pos: position
  };

  vars.xhrRequest(url, 'POST', function (response) {
    var data;
    try {
      data = JSON.parse(response);
    } catch (error) {}
    complete(request, data && data.status === 'ok' ? data : null);
  }, JSON.stringify(postdata));
}

function downloadInfo() {
  var request = ++latestRequest;
  var url = localStorage.getItem('configInfoURL');
  if (!url) return complete(request, null);
  url = url.replace(/^http:\/\/(?:www\.)?czandor\.hu\/pebble\/(words|info-example)\.php(?=$|[?#])/i,
    'https://czandor.hu/pebble/$1.php');
  setTimeout(function () {
    if (request !== latestRequest) return;
    if (localStorage.getItem('configInfoUsePos') === '1') getLocation(request, url);
    else getInfo(request, url, '');
  }, localStorage.getItem('weatherDownloaded') === '0' ? 1000 : 0);
}

module.exports.downloadInfo = downloadInfo;
module.exports.cancelDownload = function () { latestRequest++; };
