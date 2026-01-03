import { Entity, PrimaryGeneratedColumn, Column, Index, CreateDateColumn } from "typeorm";

@Entity()
export class LocationHistory {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    @Index()
    driverId!: string;

    @Column({
        type: "geometry",
        spatialFeatureType: "Point",
        srid: 4326
    })
    @Index({ spatial: true })
    location!: object; // <--- CHANGED FROM string TO object

    @Column("decimal", { precision: 10, scale: 6 })
    latitude!: number;

    @Column("decimal", { precision: 10, scale: 6 })
    longitude!: number;

    @CreateDateColumn()
    timestamp!: Date;
}