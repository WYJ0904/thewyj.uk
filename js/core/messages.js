import { navigation, access, records } from "./messages/workspace.js?release=20261219-aeris-task54-architecture";
import { admin, toolbox, practice } from "./messages/features.js?release=20261219-aeris-task54-architecture";
import { checkout, operations, journey } from "./messages/operations.js?release=20261219-aeris-task54-architecture";
import { validation, extensions } from "./messages/services.js?release=20261219-aeris-task54-architecture";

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
