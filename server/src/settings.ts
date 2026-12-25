// Docker Compose passes a setting that is not set as an empty text, so an empty one counts as missing
const setting = (name: string, defaultValue: string) => process.env[name] || defaultValue;

export interface Settings {
  host: string;
  port: number;
  mongodbUrl: string;
  /** Addresses of the proxies that may tell the address of the visitor */
  trustProxy?: string;
}

export const settings: Settings = {
  host: setting('HOST', 'localhost'),
  port: Number(setting('PORT', '8080')),
  mongodbUrl: setting('MONGODB_URL', 'mongodb://localhost:27017/todos'),
  trustProxy: setting('TRUST_PROXY', ''),
};
