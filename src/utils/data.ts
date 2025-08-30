import _ from "lodash";
import _labels from "../data/labels.json";
import _countries from "../data/countries.json";
import neighbours from "../data/neighbours.json";
import {extendedBbox, type Bbox} from "./bbox";

export const labels = _labels as GeoJSON.GeoJSON;
export const countries = _countries as GeoJSON.GeoJSON;

export const colors = ["#D6C7FF", "#EBCA8A", "#C1E599", "#E7E58F", "#98DDA1", "#83D5F4", "#B1BBF9", "#EAB38F"];

export const findCountryFeatureByCode = (code: string) => {
  if (countries.type !== "FeatureCollection") {
    return null;
  }
  return countries.features.find((feature) => feature.properties?.ISO_A2 === code);
};

export const getCountryNames = (country: string) => {
  const feature = findCountryFeatureByCode(country);
  if (!feature) {
    return [];
  }
  return [
    feature.properties?.ISO_A2,
    ...Object.entries(feature.properties ?? {})
      .filter(([key, value]) => key.startsWith("NAME_"))
      .map(([key, value]) => `${value}`),
  ].filter(Boolean);
};

export const getBboxForCountries = (countries: string[]) => {
  let bbox: Bbox = [Infinity, Infinity, -Infinity, -Infinity];

  for (const country of countries) {
    const feature = findCountryFeatureByCode(country);
    if (feature && feature.bbox) {
      bbox = extendedBbox(bbox, feature.bbox as Bbox);
    }
  }

  return bbox;
};

export const getRandomCountryWithNeighbours = () => {
  const entries = Object.entries(neighbours).filter(([key, value]) => value.length !== 0);
  const idx = Math.floor(Math.random() * entries.length);
  return {country: entries[idx][0], neighbours: entries[idx][1]};
};

export const makeColorMap = (countries: string[]): Record<string, string> => {
  const shuffledColors = _.shuffle(colors);
  return Object.fromEntries(
    countries.map((country, index) => [country, shuffledColors[index % shuffledColors.length]]),
  );
};
