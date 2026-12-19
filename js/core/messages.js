import { navigation, access, records } from "./messages/workspace.js?release=20261219-aeris-task60-shared";
import { admin, toolbox, practice } from "./messages/features.js?release=20261219-aeris-task60-shared";
import { checkout, operations, journey } from "./messages/operations.js?release=20261219-aeris-task60-shared";
import { validation, extensions } from "./messages/services.js?release=20261219-aeris-task60-shared";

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
