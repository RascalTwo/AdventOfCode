const fs = require('fs');
const assert = require('assert');


const wp = 'roygbv'

function solveOne(data: string): any{
	const remaining = data.split('')
	remaining
	let pos = 0;
	let moved = 0
	while (remaining.length){
		const next = remaining.shift()!
		const destPos = wp.indexOf(next);
			pos = (pos + 1) % wp.length
			moved++
		while (destPos !== pos){
			pos = (pos + 1) % wp.length
			moved++
		}
	}
	return moved
}


(() => {
	const data = fs.readFileSync(__dirname + '/input.in').toString();
	assert.deepStrictEqual(solveOne(`obbvb`), 16);
	//assert.deepStrictEqual(solveOne(`ror`), 7);
	assert.deepStrictEqual(solveOne(`roygbv`), 11);
	assert.deepStrictEqual(solveOne(`vbgyor`), 30);
	assert.deepStrictEqual(solveOne(`vvvvvv`), 35);
	console.log(solveOne(data));
})();


function solveTwo(data: string): any{
	return solveOne(solveTwo2(data))
}

const distToNext = (current: string, next: string) => {
	const dist = wp.indexOf(current) - wp.indexOf(next)
	if (dist === 0) return wp.length;
	return -(wp.indexOf(current) - wp.indexOf(next))
}

function solveTwo2(data: string): any{
	const remaining = data.split('')
	const newOne = []
	let pos = 0;
	while (remaining.length){
		const distances = {}
		for (const r of remaining){
			distances[r] = distToNext(wp[pos], r)
		}
		distances
		const next = Object.entries(distances).sort((a, b) => a[1] - b[1]).reverse().splice(0, 1)[0][0]
		next
		remaining.splice(remaining.indexOf(next), 1)
		newOne.push(next)
	}
	return newOne.join('')
}


(() => {
	const data = fs.readFileSync(__dirname + '/input.in').toString();
	assert.deepStrictEqual(distToNext(`r`, 'r'), 6);
	assert.deepStrictEqual(distToNext(`r`, 'b'), 4);
	assert.deepStrictEqual(solveTwo2(`rybryb`), 'rrbbyy');
	assert.deepStrictEqual(solveTwo2(`rybryb`), 'rrbbyy');
	assert.deepStrictEqual(solveTwo2(`vrvbvg`), 'rvvvbg');
	assert.deepStrictEqual(solveTwo(`rybryb`), 32);
	assert.deepStrictEqual(solveTwo(`vrvbvg`), 33);
	assert.deepStrictEqual(solveTwo(`groovyyoyo`), 55);
	assert.deepStrictEqual(solveTwo(`roygbvroygbvroygbv`), 103);
	console.log(solveTwo(data));
})();
