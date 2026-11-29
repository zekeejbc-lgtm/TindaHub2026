const fs = require('fs');
let content = fs.readFileSync('src/index.tsx', 'utf-8');

const startStr = "const DashboardView = ({ user, onNavigate }: { user: User; onNavigate?: (view: string) => void }) => {";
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
        console.log(content.substring(startIndex, endIndex));
    }
}
