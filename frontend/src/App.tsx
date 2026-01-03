import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { io } from 'socket.io-client';
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

// --- ICONS ---
const DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Different colors for visual flair (Optional, using emoji for now)
const createCarIcon = (id: string) => L.divIcon({
    className: 'custom-icon',
    html: `<div style="font-size: 24px; text-shadow: 2px 2px 4px #000;">🚖</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
});

// --- TYPES ---
type DriverState = {
    lat: number;
    lng: number; // Leaflet uses 'lng', backend sends 'long'
    lastUpdated: number;
};

function App() {
    // STATE: A dictionary of drivers { "driver-A": { lat: ..., lng: ... }, ... }
    const [drivers, setDrivers] = useState<Record<string, DriverState>>({});
    const [status, setStatus] = useState("🔴 Disconnected");
    const [totalUpdates, setTotalUpdates] = useState(0);

    useEffect(() => {
        const socket = io("http://localhost:3000");

        socket.on("connect", () => {
            console.log("Connected to WebSocket");
            setStatus("🟢 Live");
        });

        socket.on("driver-moved", (data: any) => {
            setTotalUpdates(prev => prev + 1);
            
            // MERGE new update into existing state
            setDrivers(prevDrivers => ({
                ...prevDrivers,
                [data.driverId]: {
                    lat: data.lat,
                    lng: data.long,
                    lastUpdated: Date.now()
                }
            }));
        });

        socket.on("disconnect", () => setStatus("🔴 Disconnected"));

        return () => { socket.disconnect(); };
    }, []);

    // Clean up stale drivers from the UI (Visual Garbage Collection)
    // If backend Redis expires them, they stop sending updates.
    // We can also remove them from UI if we haven't heard from them in 15s.
    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            setDrivers(prev => {
                const next = { ...prev };
                let changed = false;
                Object.keys(next).forEach(key => {
                    if (now - next[key].lastUpdated > 15000) {
                        delete next[key]; // Remove ghost cars
                        changed = true;
                    }
                });
                return changed ? next : prev;
            });
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div style={{ position: 'relative' }}>
            {/* DASHBOARD OVERLAY */}
            <div style={{
                position: 'absolute', top: 20, right: 20, zIndex: 1000,
                background: 'rgba(0,0,0,0.85)', padding: '15px', borderRadius: '12px',
                border: '1px solid #444', minWidth: '200px', boxShadow: '0 4px 15px rgba(0,0,0,0.5)'
            }}>
                <h3 style={{ margin: '0 0 10px 0', borderBottom: '1px solid #555', paddingBottom: '5px' }}>
                    Uber Fleet Command
                </h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>Status:</span> 
                    <b>{status}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span>Active Drivers:</span> 
                    <b style={{ color: '#0f0' }}>{Object.keys(drivers).length}</b>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Total Events:</span> 
                    <b>{totalUpdates}</b>
                </div>
            </div>

            <MapContainer center={[12.9716, 77.5946]} zoom={14} scrollWheelZoom={true}>
                <TileLayer
                    attribution='&copy; OpenStreetMap'
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                />

                {Object.entries(drivers).map(([id, data]) => (
                    <Marker key={id} position={[data.lat, data.lng]} icon={createCarIcon(id)}>
                        <Popup>
                            <b>{id}</b><br/>
                            Lat: {data.lat.toFixed(4)}<br/>
                            Lng: {data.lng.toFixed(4)}
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
    );
}

export default App;