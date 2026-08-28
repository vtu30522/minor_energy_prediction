const fs = require('fs');
let code = fs.readFileSync('src/components/Header.tsx', 'utf-8');
code = code.replace("import {\nimport { MessageSquare } from 'lucide-react';\n  Zap,", "import {\n  MessageSquare,\n  Zap,");
fs.writeFileSync('src/components/Header.tsx', code);
