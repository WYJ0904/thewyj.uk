import { navigation, access, records } from "./messages/workspace.js?release=20261220-aeris-joint-84c";
import { admin, toolbox, practice } from "./messages/features.js?release=20261220-aeris-joint-84c";
import { checkout, operations, journey } from "./messages/operations.js?release=20261220-aeris-joint-84c";
import { validation, extensions } from "./messages/services.js?release=20261220-aeris-joint-84c";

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
