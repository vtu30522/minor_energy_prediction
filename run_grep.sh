#!/bin/bash
grep -E "text-(red|green|blue|yellow|orange|lime|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose)" src/components/*.tsx > grep_results.txt
