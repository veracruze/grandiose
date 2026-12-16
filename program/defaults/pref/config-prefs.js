pref("general.config.obscure_value", 0);
pref("general.config.filename", "config.js");
// Sandbox needs to be disabled in release and Beta versions
pref("general.config.sandbox_enabled", false);

// New tab widgets: make clocks and weather available. The on/off toggles stay in
// Customize > Widgets > Manage widgets, because these are defaults, not locked values.
pref("browser.newtabpage.activity-stream.widgets.system.enabled", true);
pref("browser.newtabpage.activity-stream.widgets.system.clocks.enabled", true);
pref("browser.newtabpage.activity-stream.widgets.system.weather.enabled", true);
pref("browser.newtabpage.activity-stream.system.showWeather", true);
pref("browser.newtabpage.activity-stream.feeds.weatherfeed", true);