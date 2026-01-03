import { Router } from "express";
import { locationService } from "./services/location.service";

const router = Router();

router.get("/drivers", async (req, res) => {
    try {
        const { lat, long, radius } = req.query;
        
        if (!lat || !long) return res.status(400).json({ error: "Missing lat/long" });

        const drivers = await locationService.getNearbyDrivers(
            Number(lat), 
            Number(long), 
            Number(radius) || 5
        );

        res.json({ count: drivers.length, drivers });
    } catch (err) {
        res.status(500).json({ error: "Server Error" });
    }
});

export default router;