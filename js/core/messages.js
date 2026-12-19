import { navigation, access, records } from "./messages/workspace.js?release=20261219-aeris-task62-fluid-navigation";
import { admin, toolbox, practice } from "./messages/features.js?release=20261219-aeris-task62-fluid-navigation";
import { checkout, operations, journey } from "./messages/operations.js?release=20261219-aeris-task62-fluid-navigation";
import { validation, extensions } from "./messages/services.js?release=20261219-aeris-task62-fluid-navigation";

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
