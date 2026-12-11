// oxlint-disable-next-line import/order
import './config.js';
import { extendMatchers, failOnConsole } from '@devmoods/express-extras/vitest';

failOnConsole();
extendMatchers(expect);
