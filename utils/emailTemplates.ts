import i18n from 'i18n';

export const getTemplate = (templateKey: string, variables: Record<string, any> = {}) => {
    const template = i18n.__(templateKey);

    // Replace placeholders with actual values
    return Object.entries(variables).reduce((acc, [key, value]) => {
        return acc.replace(new RegExp(`{{${key}}}`, 'g'), value);
    }, template);
};