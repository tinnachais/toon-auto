import Foundation

enum Config {
    /// The GooDoo web app served by the backend (LINE login + OTP gate).
    /// Change this to your deployed backend URL (e.g. your Render URL) until goodoo.tv points at it.
    static let appURL = URL(string: "https://goodoo.tv/")!

    /// Radio Browser API (same source the web app uses).
    static let radioAPI = "https://de1.api.radio-browser.info/json/stations/search"

    /// International stations shown in CarPlay.
    static let intlStations: [Station] = [
        Station(name: "SomaFM Groove Salad", url: URL(string: "https://ice1.somafm.com/groovesalad-128-mp3")!, subtitle: "Ambient · Downtempo"),
        Station(name: "SomaFM Drone Zone", url: URL(string: "https://ice1.somafm.com/dronezone-128-mp3")!, subtitle: "Ambient"),
        Station(name: "SomaFM Lush", url: URL(string: "https://ice1.somafm.com/lush-128-mp3")!, subtitle: "Vocal · Chill"),
        Station(name: "SomaFM Secret Agent", url: URL(string: "https://ice1.somafm.com/secretagent-128-mp3")!, subtitle: "Lounge"),
        Station(name: "SomaFM Indie Pop Rocks", url: URL(string: "https://ice1.somafm.com/indiepop-128-mp3")!, subtitle: "Indie"),
    ]
}
