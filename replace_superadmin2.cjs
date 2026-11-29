const fs = require('fs');

let content = fs.readFileSync('src/index.tsx', 'utf-8');
const newComponent = fs.readFileSync('superadmin_view_update.tsx', 'utf-8');

const startStr = "const SuperAdminView = ({ user }: any) => {";
const startIndex = content.indexOf(startStr);

if (startIndex !== -1) {
    let braceCount = 0;
    let endIndex = -1;
    for (let i = startIndex + startStr.length - 1; i < content.length; i++) {
        if (content[i] === '{') braceCount++;
        else if (content[i] === '}') {
            braceCount--;
            if (braceCount === 0) {
                endIndex = i + 1;
                break;
            }
        }
    }
    
    if (endIndex !== -1) {
        content = content.substring(0, startIndex) + newComponent + content.substring(endIndex);
        fs.writeFileSync('src/index.tsx', content);
        console.log("Replaced SuperAdminView successfully");
    } else {
        console.log("Failed to find end of component");
    }
} else {
    console.log("Failed to find start of component");
}
