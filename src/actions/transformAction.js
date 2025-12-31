/**
 * 📚 LEARNING: Data Transformation Action
 * 
 * This action transforms data between workflow steps.
 * 
 * Use cases:
 * - Extract specific fields from nested objects
 * - Rename/map fields to match API requirements
 * - Format strings (uppercase, lowercase, trim)
 * - Combine multiple fields
 * - Parse JSON strings
 * 
 * Config structure:
 * {
 *   operations: [
 *     { type: "extract", from: "data.user.email", to: "email" },
 *     { type: "uppercase", field: "data.name", to: "name" },
 *     { type: "format", template: "Hello {{name}}!", to: "greeting" }
 *   ]
 * }
 */

class TransformAction {
    static async execute(config, inputData) {
        try {
            console.log(`🔄 Transforming data...`);

            const transformedData = { ...inputData }; // Start with original data

            // Execute each operation
            for (const operation of config.operations) {
                const { type, from, to, field, template, value } = operation;

                switch (type) {
                    case 'extract':
                        // Extract nested field: "data.user.email" → transformedData.email
                        const extractedValue = this.getNestedValue(inputData, from.replace('data.', ''));
                        this.setNestedValue(transformedData, to, extractedValue);
                        console.log(`📤 Extracted: ${from} → ${to} = ${extractedValue}`);
                        break;

                    case 'set':
                        // Set a static value
                        this.setNestedValue(transformedData, to, value);
                        console.log(`✏️ Set: ${to} = ${value}`);
                        break;

                    case 'uppercase':
                        // Convert to uppercase
                        const upperValue = String(this.getNestedValue(inputData, field.replace('data.', ''))).toUpperCase();
                        this.setNestedValue(transformedData, to, upperValue);
                        console.log(`   🔠 Uppercase: ${field} → ${to} = ${upperValue}`);
                        break;

                    case 'lowercase':
                        // Convert to lowercase
                        const lowerValue = String(this.getNestedValue(inputData, field.replace('data.', ''))).toLowerCase();
                        this.setNestedValue(transformedData, to, lowerValue);
                        console.log(`🔡 Lowercase: ${field} → ${to} = ${lowerValue}`);
                        break;

                    case 'trim':
                        // Trim whitespace
                        const trimValue = String(this.getNestedValue(inputData, field.replace('data.', ''))).trim();
                        this.setNestedValue(transformedData, to, trimValue);
                        console.log(`✂️ Trim: ${field} → ${to} = ${trimValue}`);
                        break;

                    case 'format':
                        // Format using template: "Hello {{name}}!"
                        const formatted = this.formatTemplate(template, transformedData);
                        this.setNestedValue(transformedData, to, formatted);
                        console.log(`📝 Format: ${to} = ${formatted}`);
                        break;

                    case 'concat':
                        // Concatenate multiple fields
                        const parts = operation.fields.map(f =>
                            this.getNestedValue(inputData, f.replace('data.', ''))
                        );
                        const concatenated = parts.join(operation.separator || ' ');
                        this.setNestedValue(transformedData, to, concatenated);
                        console.log(`🔗 Concat: ${to} = ${concatenated}`);
                        break;

                    case 'parseJSON':
                        // Parse JSON string
                        const jsonString = this.getNestedValue(inputData, field.replace('data.', ''));
                        const parsed = JSON.parse(jsonString);
                        this.setNestedValue(transformedData, to, parsed);
                        console.log(`📦 Parse JSON: ${field} → ${to}`);
                        break;

                    case 'toNumber':
                        // Convert to number
                        const numValue = Number(this.getNestedValue(inputData, field.replace('data.', '')));
                        this.setNestedValue(transformedData, to, numValue);
                        console.log(`🔢 To Number: ${field} → ${to} = ${numValue}`);
                        break;

                    case 'toString':
                        // Convert to string
                        const strValue = String(this.getNestedValue(inputData, field.replace('data.', '')));
                        this.setNestedValue(transformedData, to, strValue);
                        console.log(`📄 To String: ${field} → ${to} = ${strValue}`);
                        break;

                    default:
                        console.warn(`⚠️ Unknown transformation type: ${type}`);
                }
            }

            console.log(`✅ Data transformation completed`);

            return {
                success: true,
                transformedData: transformedData,
            };
        } catch (error) {
            console.error(`   ❌ Data transformation failed:`, error.message);
            throw new Error(`Transform action failed: ${error.message}`);
        }
    }

    /**
     * Get nested value from object using dot notation
     */
    static getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => current?.[key], obj);
    }

    /**
     * Set nested value in object using dot notation
     */
    static setNestedValue(obj, path, value) {
        const keys = path.split('.');
        const lastKey = keys.pop();
        const target = keys.reduce((current, key) => {
            if (!current[key]) current[key] = {};
            return current[key];
        }, obj);
        target[lastKey] = value;
    }

    /**
     * Format template string with variables
     * Example: "Hello {{name}}!" with {name: "John"} → "Hello John!"
     */
    static formatTemplate(template, data) {
        return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
            const value = data[key];
            return value !== undefined ? value : match;
        });
    }
}

module.exports = TransformAction;
