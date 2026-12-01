const fs = require('fs');
const assert = require('assert');



function solve(data: string, common: 'Most' | 'Least'): any {
	return Object.entries(
		data.trim().split('\n')
			.map(Number)
			.reduce((counts, number) => ({
				...counts,
				[number]: (counts[number] || 0) + 1
			}), {} as Record<number, number>))
		.sort(common === 'Most' ? ([_, a], [__, b]) => b - a : ([_, a], [__, b]) => a - b)
		.slice(0, 3)
		.map(([num]) => +num)
		.reduce((num, next) => num * next, 1)
}

function solveOne(data: string): any {
	return solve(data, 'Most')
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


function solveTwo(data: string): any {
	return solve(data, 'Least')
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
