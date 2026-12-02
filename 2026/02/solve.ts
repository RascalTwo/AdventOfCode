const fs = require('fs');
const assert = require('assert');


const WAYPOINTS = 'roygbv' as const

const distanceBetweenWaypoints = (a: string, b: string) => {
	let distance = WAYPOINTS.indexOf(b) - WAYPOINTS.indexOf(a)
	if (distance <= 0) distance += WAYPOINTS.length
	return distance;
}

function solveOne(data: string): any {
	return data
		.split('')
		.reduce((traveled, waypoint) =>
			traveled + distanceBetweenWaypoints(WAYPOINTS[traveled % WAYPOINTS.length], waypoint), 0
		)
}


(() => {
	const data = fs.readFileSync(__dirname + '/input.in').toString();
	assert.deepStrictEqual(distanceBetweenWaypoints(`v`, 'b'), 5);
	assert.deepStrictEqual(distanceBetweenWaypoints(`r`, 'r'), 6);
	assert.deepStrictEqual(distanceBetweenWaypoints(`r`, 'b'), 4);
	assert.deepStrictEqual(distanceBetweenWaypoints(`b`, 'o'), 3);
	assert.deepStrictEqual(solveOne(`obbvb`), 16);
	assert.deepStrictEqual(solveOne(`roygbv`), 11);
	assert.deepStrictEqual(solveOne(`vbgyor`), 30);
	assert.deepStrictEqual(solveOne(`vvvvvv`), 35);
	console.log(solveOne(data));
})();


function solveTwo(data: string): any {
	return solveOne(rearrangeToLeastOptimal(data))
}

function rearrangeToLeastOptimal(data: string): any {
	const remainingWaypoints = data.split('').reduce((counts, waypoint) => ({
		...counts,
		[waypoint]: (counts[waypoint] || 0) + 1
	}), {} as Record<string, number>)
	let leastOptimalWaypoints = ''
	for (let position = 0, keys = Object.keys(remainingWaypoints); keys.length; keys = Object.keys(remainingWaypoints)) {
		const worst = Object.keys(remainingWaypoints).reduce((worst, waypoint) =>
			distanceBetweenWaypoints(WAYPOINTS[position], waypoint) > distanceBetweenWaypoints(WAYPOINTS[position], worst)
				? waypoint
				: worst
		)
		position = WAYPOINTS.indexOf(worst)
		leastOptimalWaypoints += worst.repeat(remainingWaypoints[worst])
		delete remainingWaypoints[worst]
	}
	return leastOptimalWaypoints;
}


(() => {
	const data = fs.readFileSync(__dirname + '/input.in').toString();
	assert.deepStrictEqual(rearrangeToLeastOptimal(`rybryb`), 'rrbbyy');
	assert.deepStrictEqual(rearrangeToLeastOptimal(`rybryb`), 'rrbbyy');
	assert.deepStrictEqual(rearrangeToLeastOptimal(`vrvbvg`), 'rvvvbg');
	assert.deepStrictEqual(solveTwo(`rybryb`), 32);
	assert.deepStrictEqual(solveTwo(`vrvbvg`), 33);
	assert.deepStrictEqual(solveTwo(`groovyyoyo`), 55);
	assert.deepStrictEqual(solveTwo(`roygbvroygbvroygbv`), 103);
	console.log(solveTwo(data));
})();
