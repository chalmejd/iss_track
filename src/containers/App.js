import React, { useState, useEffect } from 'react';
import './App.css';
import Map from '../components/Map';

function App() {
  // null until the first position arrives
  const [locData, setLocData] = useState(null);
  const [error, setError] = useState(false);

  // Get the position right away, then every 5 seconds
  useEffect(() => {
      let stopped = false;

      const updateLocation = async () => {
        try {
          const resp = await fetch('http://api.open-notify.org/iss-now.json');
          if (!resp.ok) {
            throw new Error(`HTTP ${resp.status}`);
          }
          const current = await resp.json();
          if (!current.iss_position) {
            throw new Error('No position in the response');
          }
          if (!stopped) {
            setLocData(current);
            setError(false);
          }
        } catch {
          // Keep the last known position and try again on the next interval
          if (!stopped) {
            setError(true);
          }
        }
      };

      updateLocation();
      const intervalID = setInterval(updateLocation, 5000);

      return () => {
        stopped = true;
        clearInterval(intervalID);
      };
    }, []);

  const unixConvert = (timestamp) => {
    var date = new Date(timestamp * 1000);
    var hours = "0" + date.getHours();
    var minutes = "0" + date.getMinutes();
    var seconds = "0" + date.getSeconds();
    return `${hours.substr(-2)}:${minutes.substr(-2)}:${seconds.substr(-2)}`;
  }

  const lat = locData?.iss_position.latitude;
  const long = locData?.iss_position.longitude;

  return (
    <div className="App">
        <h1>ISS TRACKER</h1>
        <h3>Updated at: {locData ? unixConvert(locData.timestamp) : '--:--:--'}</h3>
        <p>{locData ? `Longitude: ${long}; Latitude: ${lat};` : 'Waiting for position...'}</p>
        {error && <p role="alert">Could not get the ISS position. Trying again every 5 seconds.</p>}
        <Map long={locData ? Number(long) : null} lat={locData ? Number(lat) : null} />
    </div>
  );

}

export default App;
