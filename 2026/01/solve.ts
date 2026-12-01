const fs = require('fs');
const assert = require('assert');



function solveOne(data: string): any{
	const counts = data.trim().split('\n').map(Number).reduce((counts, num) => {
		counts[num] = (counts[num] || 0) + 1;
		return counts;
	}, {})
	return Object.entries(counts).sort(([akey, avalue], [bkey, bvalue]) => avalue - bvalue).reverse().slice(0, 3).map(([num]) => num).reduce((num, next) => num * next, 1)
}


(() => {
	const data = fs.readFileSync(__dirname + '/input.in').toString();
	assert.deepStrictEqual(solveOne(`57
57
55
57
76
78
57
45
43
78
43
76
43
78
57
45
57
76
43
43
76`), 186276);
	console.log(solveOne(data));
})();


function solveTwo(data: string): any{
	const counts = data.trim().split('\n').map(Number).reduce((counts, num) => {
		counts[num] = (counts[num] || 0) + 1;
		return counts;
	}, {})
	return Object.entries(counts).sort(([akey, avalue], [bkey, bvalue]) => avalue - bvalue).slice(0, 3).map(([num]) => num).reduce((num, next) => num * next, 1)
}


(() => {
	const data = fs.readFileSync(__dirname + '/input.in').toString();
	assert.deepStrictEqual(solveTwo(`57
57
55
57
76
78
57
45
43
78
43
76
43
78
57
45
57
76
43
43
76`), 193050);
	console.log(solveTwo(data));
})();
