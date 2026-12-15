// Optional explicit language fields match the existing title/description convention.
module.exports = function (migration) {
  for (const type of ['category', 'product']) {
    const model = migration.editContentType(type);
    for (const [suffix, language] of Object.entries({
      SR: 'Serbian',
      EN: 'English',
      HU: 'Hungarian',
      DE: 'German',
      RU: 'Russian',
    })) {
      const id = `imageAlt${suffix}`;
      model
        .createField(id)
        .name(`Photo description (${language})`)
        .type('Symbol')
        .localized(false)
        .required(false)
        .validations([{ size: { max: 300 } }]);
      model.changeFieldControl(id, 'builtin', 'singleLine', {
        helpText:
          'Describe the visible food or setting in this language. Leave blank to use the translated entry title. Do not list SEO keywords.',
      });
    }
  }
};
