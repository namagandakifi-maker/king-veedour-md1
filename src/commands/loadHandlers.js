/**
 * Requiring these files runs their registerHandler(...) calls, populating
 * the in-memory handler map that registry.js's dispatcher reads from.
 */
require('./handlers/general');
require('./handlers/owner');
require('./handlers/group');
require('./handlers/media');
require('./handlers/fun');
require('./handlers/utility');
require('./handlers/ai');
require('./handlers/downloader');
