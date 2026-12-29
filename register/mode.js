// This is the live version. Cards made with it go in the real register, where nothing can be deleted.
// To test, change false to true. Test cards have their own salt and label, so they never open or appear in the live version.
self.TEST = false;
self.SALT = self.TEST ? 'TESTopenwill' : 'OpenWillRegister';
self.LABEL = self.TEST ? 'OpenWillRegister-TEST' : 'OpenWillRegister';
