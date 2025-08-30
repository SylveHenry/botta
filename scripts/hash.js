const crypto = require('crypto');
const rawString = 'twitter1952483144659058688';
const hash = '0x' + crypto.createHash('sha256').update(rawString).digest('hex');
console.log(hash);