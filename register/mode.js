// TEST mode uses its own salt and its own label on the blockchain, so test cards can never open or appear in the live version.
// To go live, change true to false. Nothing else changes.
self.TEST = true;
self.SALT = self.TEST ? 'TESTopenwill' : 'OpenWillRegister';
self.LABEL = self.TEST ? 'OpenWillRegister-TEST' : 'OpenWillRegister';
