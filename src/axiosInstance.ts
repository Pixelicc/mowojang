import axios from "axios";
import { type AxiosCacheInstance, setupCache } from "axios-cache-interceptor";
import type { AxiosOptions } from "../types/index.d.ts";
import { LogLevels, type Logger } from "@pixelic/logger";
import { formatRequestDuration } from "./utils.js";
import setupFallback from "./fallback.js";

declare const VERSION: [string];

const isDebugEnabled = (logger: Logger): boolean => LogLevels.DEBUG >= LogLevels[logger.minLevel];

export default (options: AxiosOptions, logger: Logger): AxiosCacheInstance => {
  const instance = setupCache(
    axios.create({
      timeout: options?.timeout ?? 10000,
      maxRedirects: 0,
      validateStatus: (status) => status === 200 || status === 404 || status === 400,
      headers: {
        "User-Agent": `axios/${axios.VERSION} mowojang/${VERSION[0]} (https://www.npmjs.com/package/mowojang)`,
        Accept: "application/json",
      },
    }),
    {
      methods: ["get", "post"],
      cacheTakeover: false,
      cachePredicate: {
        statusCheck: (status) => status === 200 || status === 404,
      },
      ...options?.cache,
    },
  );
  instance.interceptors.request.use((req) => {
    // @ts-expect-error
    req.internalId = Math.random().toString(16).slice(2, 10).padEnd(8, "0");
    return req;
  });
  setupFallback(instance, options, logger);
  instance.interceptors.response.use(
    (res) => {
      if (res.cached && isDebugEnabled(logger)) {
        logger.debug(
          "Mowojang",
          `${res.stale ? "GET-CACHE-STALE" : "GET-CACHE"} ${axios.getUri(res.config)} (${formatRequestDuration(res.duration)})`,
          // @ts-expect-error
          res.config.internalId,
        );
      }
      if (isDebugEnabled(logger)) {
        logger.debug(
          "Mowojang",
          `${res.config.method?.toUpperCase()} ${axios.getUri(res.config)} (${formatRequestDuration(res.duration)})`,
          // @ts-expect-error
          res.config.internalId,
        );
      }
      return res;
    },
    (err) => {
      if (isDebugEnabled(logger) && err.config) {
        logger.debug(
          "Mowojang",
          `${err.config.method?.toUpperCase()} ${axios.getUri(err.config)} (${formatRequestDuration(err.response?.duration)})`,
          err.config.internalId,
        );
      }
      return Promise.reject(err);
    },
  );
  return instance;
};
