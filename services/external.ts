
export interface WeatherData {
  current_weather: {
    temperature: number;
    windspeed: number;
    winddirection: number;
    weathercode: number;
    time: string;
  };
}

export const fetchWeather = async (lat: number, lng: number): Promise<WeatherData> => {
  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`
    );
    if (!response.ok) throw new Error("Weather API failed");
    return await response.json();
  } catch (error) {
    console.error("External API Error:", error);
    throw error;
  }
};
