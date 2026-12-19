import { navigation, access, records } from "./messages/workspace.js?release=20261219-aeris-task65-pull-refresh-r2";
import { admin, toolbox, practice } from "./messages/features.js?release=20261219-aeris-task65-pull-refresh-r2";
import { checkout, operations, journey } from "./messages/operations.js?release=20261219-aeris-task65-pull-refresh-r2";
import { validation, extensions } from "./messages/services.js?release=20261219-aeris-task65-pull-refresh-r2";

// Preserve the original iteration order for consumers of the complete catalogue.
export const messages = {
  ...navigation,
  ...access,
  ...records,
  ...admin,
  ...toolbox,
  ...practice,
  ...checkout,
  ...operations,
  ...journey,
  ...validation,
  ...extensions,
};
