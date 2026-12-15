const fs = require('fs');

async function test() {
    const folderPath = 'D:\\unittest\\example-launchpad-ui';
    console.log('Sample clone path for manual checks:', folderPath);

    const content = fs.readFileSync('./src/services/coverageRunner.js', 'utf8');
    if (content.includes('findNearestJestConfig')) {
        console.log('findNearestJestConfig is implemented');
    } else {
        console.log('findNearestJestConfig is MISSING');
    }

    if (content.includes('fs.realpathSync(folderPath)')) {
        console.log('fs.realpathSync(folderPath) is used');
    }
}

test();