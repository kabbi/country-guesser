import _ from "lodash";
import cx from "classnames";
import {useEffect, useState, useMemo, type FC, useRef, useReducer} from "react";
import Map, {Source, Layer, type MapRef} from "react-map-gl/maplibre";
import type {ExpressionSpecification, FilterSpecification, StyleSpecification} from "maplibre-gl";
import {getInitialGameState, handleGameAction} from "./utils/game";
import {countries, getBboxForCountries, labels} from "./utils/data";
import "maplibre-gl/dist/maplibre-gl.css";
import classNames from "./App.module.css";

const mapStyle: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [],
  glyphs: "/font/{fontstack}/{range}.pbf",
};

export const App: FC = () => {
  const map = useRef<MapRef>(null);

  const [gameState, dispatch] = useReducer(handleGameAction, null, getInitialGameState);
  const [hoveredFeatureId, setHoveredFeatureId] = useState<string | number | null>(null);

  const knownCountryFilter = useMemo(
    (): FilterSpecification => ["in", ["get", "ISO_A2"], ["literal", gameState.knownCountries]],
    [gameState.knownCountries],
  );

  const unknownCountryFilter = useMemo(
    (): FilterSpecification => ["in", ["get", "ISO_A2"], ["literal", gameState.unknownCountries]],
    [gameState.unknownCountries],
  );

  const fillColorExpression = useMemo(
    () =>
      [
        "match",
        ["get", "ISO_A2"],
        ...Object.entries(gameState.colorByCountry).flat(),
        "#ffffff",
      ] as any as ExpressionSpecification,
    [gameState.colorByCountry],
  );

  // Zoom to current country
  useEffect(() => {
    if (!map.current) {
      return;
    }

    const bbox = getBboxForCountries([...gameState.knownCountries, ...gameState.unknownCountries]);
    map.current.fitBounds(bbox, {
      animate: false,
      padding: 64,
    });
  }, [gameState.key]);

  // Highlight hovered country
  useEffect(() => {
    if (!hoveredFeatureId) {
      return () => {};
    }
    const feature = {source: "countries", id: hoveredFeatureId};
    map.current?.setFeatureState(feature, {hovered: true});
    return () => map.current?.setFeatureState(feature, {hovered: false});
  }, [hoveredFeatureId]);

  // Load stats
  useEffect(() => {
    try {
      const stats = localStorage.getItem("stats");
      if (!stats) {
        dispatch({type: "load-stats", stats: null});
        return;
      }
      dispatch({type: "load-stats", stats: JSON.parse(stats)});
    } catch (error) {
      // Just ignore
    }
  }, []);

  // Persist stats
  useEffect(() => {
    if (!gameState.statsLoaded) {
      return;
    }
    try {
      localStorage.setItem("stats", JSON.stringify(gameState.stats));
    } catch (error) {
      // Just ignore
    }
  }, [gameState.stats]);

  return (
    <>
      <Map
        ref={map}
        mapStyle={mapStyle}
        style={{width: "100%", height: "100%"}}
        interactiveLayerIds={["country-fill"]}
        onMouseMove={(event) => {
          const featureId = event.features?.[0]?.id ?? null;
          setHoveredFeatureId(featureId);
        }}
        onClick={(event) => {
          const country = event.features?.[0]?.properties?.ISO_A2;
          if (country) {
            dispatch({type: "click-country", country, clickCoords: [event.point.x, event.point.y]});
          } else {
            dispatch({type: "click-nothing"});
          }
        }}
      >
        <Layer
          id="background"
          type="background"
          paint={{
            "background-color": "#D8F2FF",
          }}
        />

        <Source id="countries" type="geojson" data={countries} generateId>
          <Layer
            type="fill"
            filter={knownCountryFilter}
            paint={{
              "fill-color": fillColorExpression,
            }}
          />
          <Layer
            type="line"
            filter={knownCountryFilter}
            paint={{
              "line-color": "white",
              "line-opacity": 0.8,
              "line-width": 2,
            }}
          />
          <Layer
            id="country-fill"
            type="fill"
            filter={unknownCountryFilter}
            paint={{
              "fill-color": fillColorExpression,
              "fill-opacity": ["case", ["boolean", ["feature-state", "hovered"], false], 0.8, 0.5],
            }}
          />
          <Layer
            type="line"
            filter={unknownCountryFilter}
            paint={{
              "line-color": [
                "case",
                ["==", ["get", "ISO_A2"], gameState.currentGuess?.forCountry ?? ""],
                "black",
                "white",
              ],
              "line-opacity": 0.8,
              "line-width": 2,
            }}
          />
        </Source>

        <Source id="labels" type="geojson" data={labels}>
          <Layer
            type="symbol"
            filter={knownCountryFilter}
            layout={{
              "text-field": ["get", "NAME_EN"],
              "text-font": ["Open Sans Semibold"],
              "text-allow-overlap": true,
            }}
            paint={{}}
          />
          <Layer
            type="symbol"
            filter={unknownCountryFilter}
            layout={{
              "text-field": "?",
              "text-font": ["Open Sans Semibold"],
            }}
            paint={{}}
          />
        </Source>
      </Map>

      <div className={classNames.controls}>
        <div className={classNames.stats}>
          <span>Total games</span>
          <span>{gameState.stats.skippedRuns + gameState.stats.successfullRuns}</span>
          <span>Total guesses</span>
          <span>{gameState.stats.successfullGuesses + gameState.stats.failedGuesses}</span>
          <span>Guess rate</span>
          <span>
            {gameState.stats.totalGuesses !== 0
              ? ((gameState.stats.successfullGuesses / gameState.stats.totalGuesses) * 100).toFixed(2)
              : 0}
            %
          </span>
        </div>
        <div className={classNames.actions}>
          <button
            type="button"
            onClick={() => {
              dispatch({type: "next-run"});
            }}
          >
            {gameState.unknownCountries.length === 0 ? "Next" : "Skip"}
          </button>
          {gameState.unknownCountries.length !== 0 && (
            <button
              type="button"
              onClick={() => {
                dispatch({type: "give-up"});
              }}
            >
              Give Up
            </button>
          )}
        </div>
      </div>

      {gameState.currentGuess && (
        <div
          className={classNames.inputContainer}
          style={{
            left: gameState.currentGuess.clickCoords[0],
            top: gameState.currentGuess.clickCoords[1],
          }}
        >
          <input
            className={cx(classNames.input, gameState.currentGuess.failed && classNames.inputError)}
            autoFocus
            type="text"
            placeholder="Your guess?"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                dispatch({type: "click-nothing"});
                return;
              }
              if (event.key === "Enter") {
                dispatch({type: "submit-guess", guess: event.target.value});
                return;
              }
            }}
          />
        </div>
      )}
    </>
  );
};
