import { Material } from '../entities/material/material';
import { TripUnit } from '../entities/trip/trip';
import { Worksite } from '../entities/worksite/worksite';

const round2 = (value: number): number => Math.round(value * 100) / 100;

export interface TripCalc {
  volume: number;
  defaultPrice: number | undefined;
}

export const calcTrip = (
  worksite: Worksite | undefined,
  material: Material | undefined,
  unit: TripUnit,
  quantity: number,
  km: number,
): TripCalc => {
  const amount = Number(quantity) || 0;
  const density = material?.densityTonsPerM3 ?? 0;
  const volume = unit === 'ton' ? (density > 0 ? round2(amount / density) : 0) : amount;
  const distance = Number(km) || 0;
  const tariff = worksite?.kmTariff ?? 0;
  const defaultPrice =
    worksite?.chargeType === 'km'
      ? distance > 0 && tariff > 0
        ? round2(distance * tariff)
        : undefined
      : (material?.pricePerM3 ?? undefined);
  return { volume, defaultPrice };
};

export const tripTotal = (volume: number, price: number): number =>
  Math.round((Math.round(Number(volume) * 100) * Math.round(Number(price) * 100)) / 10000);
