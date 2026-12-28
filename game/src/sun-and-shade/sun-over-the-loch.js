// Where the sun stands at an hour of a winter day, seen from a sheet that points in a given compass direction.
export function sunOverTheLoch(hour, loch) {
  const latitude = (loch.latitude ?? 57) * RAD;
  const declination = (loch.declination ?? -17) * RAD;
  const hourAngle = (hour - 12) * 15 * RAD;
  const sinAltitude = Math.sin(latitude) * Math.sin(declination)
    + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle);
  const altitude = Math.asin(sinAltitude);
  const azimuth = Math.PI + Math.atan2(
    Math.sin(hourAngle),
    Math.cos(hourAngle) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude),
  );
  const bearing = azimuth - loch.heading * RAD;
  return {
    altitude,
    azimuth,
    slope: Math.tan(Math.max(altitude, 0.02)),
    towardsX: Math.sin(bearing),
    towardsY: Math.cos(bearing),
  };
}

const RAD = Math.PI / 180;

export function clockText(hour) {
  const minutes = Math.round(hour * 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}
