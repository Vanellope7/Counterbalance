const err_tolerance = 1E-8;

//////////////DAWA 函数///////////////////
class Node {
    constructor(key) {
        this.count = 1;
        this.key = key;
        this.fix = Math.floor(Math.random() * 32768);
        this.sum = key;
        this.left = 0;
        this.right = 0;
    }
}

class Res {
    constructor() {
        this.lct = 0;
        this.rct = 0;
        this.lsum = 0;
        this.rsum = 0;
    }
}

function leftRot(x) {
    let y = x.right;
    if (!y) return;
    x.right = y.left;
    y.left = x;
    x = y;

    x.count = 1;
    x.sum = x.key;
    y = x.left;
    if(y!=0) {
        y.count = 1;
        y.sum = y.key;
        if ( y.left != 0 )    {
            y.count += y.left.count;
            y.sum += y.left.sum;
        }
        if ( y.right != 0 )    {
            y.count += y.right.count;
            y.sum += y.right.sum;
        }
        x.count += y.count;
        x.sum += y.sum;
    }
    if(x.right != 0) {
        x.count += x.right.count;
        x.sum += x.right.sum;
    }

    return x;
}

function rightRot(x) {
    let y = x.left;
    if (!y) return;
    x.left = y.right;
    y.right = x;
    x = y;

    x.count = 1;
    x.sum = x.key;
    y = x.right;
    if ( y!= 0 ) {
        y.count = 1;
        y.sum = y.key;
        if ( y.left != 0 )    {
            y.count += y.left.count;
            y.sum += y.left.sum;
        }
        if ( y.right != 0 )    {
            y.count += y.right.count;
            y.sum += y.right.sum;
        }
        x.count += y.count;
        x.sum += y.sum;
    }
    if ( x.left != 0 )    {
        x.count += x.left.count;
        x.sum += x.left.sum;
    }

    return x;
}
function insert(root, key) {
    if (!root) {
        let ret = new Node(key);
        ret.left = ret.right = 0;
        return ret;
    }
    if (key < root.key) {
        root.count++;
        root.sum += key;
        root.left = insert(root.left, key);
        if (root.left.fix < root.fix) {
            root = rightRot(root);
        }
    } else {
        root.count++;
        root.sum += key;
        root.right = insert(root.right, key);
        if (root.right.fix < root.fix) {
            root = leftRot(root);
        }
    }
    return root;
}

function remove(root, key) {
    if (!root) return 0;
    if (key < root.key - err_tolerance) {
        let leftZero = root.left
        root.left = remove(root.left, key);
        if(leftZero) {
            root.count --;
            root.sum -= key;
        }
    } else if (key > root.key + err_tolerance) {
        let rightZero = root.right;
        root.right = remove(root.right, key);
        if(rightZero) {
            root.count --;
            root.sum -= key;
        }
    } else {
        if (!root.left || !root.right) {
            root = root.left || root.right;
        } else if (root.left.fix < root.right.fix) {
            root = rightRot(root);
            let rightZero = root.right;
            root.right = remove(root.right, key);
            if(rightZero) {
                root.count --;
                root.sum -= key;
            }
        } else {
            root = leftRot(root);
            let leftZero = root.left
            root.left = remove(root.left, key);
            if(leftZero) {
                root.count --;
                root.sum -= key;
            }
        }
    }

    return root;
}

function delNode(root) {
    if (!root) return;
    delNode(root.left);
    delNode(root.right);
}

function search(root, e) {
    if (!root) return new Res();
    let cur;
    if (e < root.key) {
        cur = search(root.left, e);
        cur.rct++;
        cur.rsum += root.key;
        if (root.right) {
            cur.rct += root.right.count;
            cur.rsum += root.right.sum;
        }
    } else {
        cur = search(root.right, e);
        cur.lct++;
        cur.lsum += root.key;
        if (root.left) {
            cur.lct += root.left.count;
            cur.lsum += root.left.sum;
        }
    }
    return cur;
}

function L1partition_approx(hist, n1, x, n, epsilon, ratio, seed) {
    let m = Math.floor(Math.log(n) / Math.log(2))+1
    let score = new Array(n).fill(null).map(() => new Array(m).fill(0));
    let invepsilon1 = 1.0 / (epsilon * ratio);
    let invepsilon2 = 1.0 / (epsilon - epsilon * ratio);
    let rng = new MTRand53(seed);
    let invn = 1.0 / n;
    let len = 1;
    let off = 0;
    while( len <= n) {
        let root = new Node(x[0]);
        let sum = x[0];
        let invlen = 1 / len;
        for(let i=1;i<len;i++) {
            root = insert(root, x[i]);
            sum += x[i];
        }
        for(let i=len-1;i<n;i++) {
            let avg = sum / len;
            let r = 0.5 - Math.random();
            let lap =  0;
            if(len > 1) {
                lap = (2.0 - invlen - invn) * invepsilon1*sgn(r)*Math.log(1.0-2.0*Math.abs(r))
            }
            let loc = search(root, avg);
            score[i][off] = (loc.lct - loc.rct)*avg - loc.lsum + loc.rsum;
            score[i][off] += invepsilon2 + lap;
            score[i][off] = (score[i][off] < invepsilon2) ? invepsilon2 : score[i][off];
            if (i < n-1) {
                sum += x[i+1] - x[i-len+1];
                // console.log(x[i+1], x[i-len+1]);
                root = insert(root, x[i+1]);
                root = remove(root, x[i-len+1]);
                // console.log('xxx')
            }
        }
        len <<= 1;
        off ++;
        delNode(root);
    }

    let cumscore = new Array(n + 1).fill(0);
    let lbound = new Array(n + 1).fill(-1);

    for (let i = 0; i < n; i++) {
        cumscore[i + 1] = cumscore[i] + score[i][0];
        lbound[i + 1] = i;
        len = 2
        for (let j = 1;len<=i+1 ; j++) {

            let curscore = cumscore[i-len+1] + score[i][j];
            if (curscore < cumscore[i + 1]) {
                lbound[i + 1] = i-len+1;
                cumscore[i + 1] = curscore;
            }
            len <<= 1
        }
    }

    let j = n;
    for (let i = 0; i <= n && j > -1; i++) {
        hist[i] = j;
        j = lbound[j];
    }
    return hist
}

class MTRand53 {
    constructor(seed) {
        this.seed = seed;
        // Initialize RNG state
    }

    next() {
        // Implement RNG logic
        return Math.random(); // Placeholder RNG
    }
}

function sgn(x) {
    return x < 0 ? -1 : 1;
}

class greedyH_engine {
    constructor(branch=2, granu=100) {
        this._branch = branch
        this._granu = granu
    }
    Run(QtQ, x, epsilon) {
        /**
         * QtQ - given the workload Q in matrix form, QtQ is the
         *       multiplication between the transpose of Q and Q.
         */


        x = Array.from(x);

        const n = x.length;
        const [err, inv, dist, query] = this._GreedyHierByLv(QtQ, n, 0, );
        const qmat = [];
        const y2 = [];

        for (let c = 0; c < dist.length; c++) {
            if (dist[c] > 0) {
                const [lb, rb] = query[c];
                const currow = new Array(n).fill(0);
                for (let i = lb; i <= rb; i++) {
                    currow[i] = dist[c];
                }
                qmat.push(currow);
                y2.push(x.slice(lb, rb + 1).reduce((a, b) => a + b, 0) * dist[c]);
            }
        }
        // if(qmat.length === 0) {
        //     console.log('xxx')
        // }
        const qmatTransposed = this.transpose(qmat);
        const noisyY2 = y2.map(v => [v + this.laplaceNoise(1.0 / epsilon)]);

        return this.matrixMultiplyM(inv, this.matrixMultiplyM(qmatTransposed, noisyY2));
    }

    hstack(arrayOfArrays) {
        return arrayOfArrays.reduce((acc, curr) => acc.concat(curr), []);
    }

    _GreedyHierByLv(fullQtQ, n, offset, depth = 0, withRoot = false) {
        /**
         * Compute the weight distribution of one node of the tree by minimizing
         * error locally.
         *
         * fullQtQ - the same matrix as QtQ in the Run method
         * n - the size of the submatrix that is corresponding to current node
         * offset - the location of the submatrix in fullQtQ that is corresponding to current node
         * depth - the depth of current node in the tree
         * withRoot - whether the accurate root count is given
         */

        if (n === 1) {
            return [
                this.norm(fullQtQ, 2) ** 2,
                [[1.0]],
                [1.0],
                [[offset, offset]]
            ];
        }

        const QtQ = fullQtQ.map(row => row.slice(offset, offset + n));
        if (QtQ.every(row => Math.min(...row) === Math.max(...row))) {
            const mat = Array.from({ length: n }, () => new Array(n).fill(1.0 / (n ** 2)));
            return [
                this.norm(QtQ, 2) ** 2,
                mat,
                [1.0],
                [[offset, offset + n - 1]]
            ];
        }

        let bound;
        if (n <= this._branch) {
            bound = Array.from({ length: n }, (_, i) => [i, i + 1]);
        } else {
            const rem = n % this._branch;
            const step = Math.floor((n - rem) / this._branch);
            const swi = (this._branch - rem) * step;
            const sep = [...Array(swi).keys()].filter(i => i % step === 0).concat(
                [...Array(n - swi).keys()].filter(i => i % (step + 1) === 0).map(v => v + swi), n);
            bound = sep.slice(0, -1).map((v, i) => [v, sep[i + 1]]);
        }

        const results = bound.map(c =>
            this._GreedyHierByLv(fullQtQ, c[1] - c[0], offset + c[0], depth + 1)
        );

        const [serr, sinv, sdist, sq] = results.reduce((acc, res) => {
            acc[0].push(res[0]);
            acc[1].push(res[1]);
            acc[2].push(res[2]);
            acc[3].push(res[3]);
            return acc;
        }, [[], [], [], []]);

        // Step 1: Compute invAuList and invAu
        const invAuList = sinv.map(c => {
            let ret = [];
            let columnLen = c[0].length;
            for(let i=0;i<columnLen;i++) {
                let sv = 0;
                for(let j=0;j<c.length;j++) {
                    sv += c[j][i];
                }
                ret.push(sv);
            }
            return ret;
        });
        const invAu = this.hstack(invAuList);
        const k = sum(invAu);

        // Step 2: Calculate m1
        const m1 = bound.reduce((acc, rng, i) => {
            const v = [invAuList[i]];
            const subQtQ = QtQ.map(row => row.slice(rng[0], rng[1]));
            const normVal = this.norm(this.matrixMultiplyM(subQtQ, v), 2) ** 2;
            return acc + normVal;
        }, 0);

        // Step 3: Calculate m
        const m = this.norm(this.matrixMultiplyM(QtQ, invAu.map(d => [d])), 2) ** 2;
        const sumerr = sum(serr);

        // Step 4: Decay calculation
        const decay = 1.0 / Math.pow(this._branch, depth / 2.0);
        const err1 = Array.from({ length: 100 }, (_, i) => (100 - i) ** 2);
        const err2 = Array.from({ length: 100 }, (_, i) => i ** 2 * decay);

        const toterr = err1.map((e1, i) => {
            const e2 = err2[i];
            return 1.0 / e1 * (sumerr - ((m - m1) * decay + m1) * e2 / (e1 + e2 * k));
        });

        const err = Math.min(...toterr) * 100 ** 2;
        const minIndex = toterr.indexOf(Math.min(...toterr));
        const perc = 1 - minIndex / 100;

        const inv = this.matrixMultiplyC(this.matrixSubtract(this.blockDiag(...sinv) ,  this.matrixMultiplyC(this.matrixMultiplyM(
                    this.transpose([invAu]),
                    [invAu]
                ), (1 - perc) ** 2 / (perc ** 2 + k * (1 - perc) ** 2))), (1/perc)**2)

        const dist = [1 - perc, ...this.hstack(sdist).map(v => perc * v)];

        return [
            err,
            inv,
            dist,
            [[offset, offset + n - 1], ...sq.flat()]
        ];
    }

    transpose(matrix) {
        return matrix[0].map((_, colIndex) => matrix.map(row => row[colIndex]));
    }

    blockDiag(...matrices) {
        // 确定结果矩阵的大小
        const totalRows = matrices.reduce((acc, mat) => acc + mat.length, 0);
        const totalCols = matrices.reduce((acc, mat) => acc + mat[0].length, 0);

        // 初始化结果矩阵为零矩阵
        const result = Array.from({ length: totalRows }, () => Array(totalCols).fill(0));

        let currentRow = 0;
        let currentCol = 0;

        // 遍历每个矩阵，将其放到结果矩阵的正确位置
        matrices.forEach(matrix => {
            const rows = matrix.length;
            const cols = matrix[0].length;

            for (let i = 0; i < rows; i++) {
                for (let j = 0; j < cols; j++) {
                    result[currentRow + i][currentCol + j] = matrix[i][j];
                }
            }

            // 更新行列偏移量，准备放置下一个矩阵
            currentRow += rows;
            currentCol += cols;
        });

        return result;
    }

    matrixMultiplyM(A, B) {
        if(A[0].length !== B.length) {
            B = B[0].map(d => [d]);
        }
        return A.map(row => B[0].map((_, colIndex) =>
            row.reduce((sum, elm, i) => sum + elm * B[i][colIndex], 0))
        );
    }

    matrixMultiplyC(A, c) {
        return A.map(row => row.map(d => c*d));
    }

    matrixSubtract(A, B) {
        return A.map((row, rowI) => row.map((d, i) => d - B[rowI][i]));
    }

    laplaceNoise(scale) {
    const U1 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内
    const U2 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内

    // 拉普拉斯噪声公式
    return 0 - scale * Math.sign(U1) * Math.log(1 - 2 * Math.abs(U2));
    }

    norm(input, order = 2) {
        // 检查 input 是向量还是矩阵
        const isMatrix = Array.isArray(input[0]);

        if (!isMatrix) {
            // 向量范数计算
            return this.vectorNorm(input, order);
        } else {
            // 矩阵范数计算（默认 Frobenius 范数，即矩阵元素平方和的平方根）
            return this.matrixNorm(input, order);
        }
    }

// 向量范数的实现
    vectorNorm(vector, order) {
        if (order === Infinity) {
            return Math.max(...vector.map(Math.abs));
        } else if (order === -Infinity) {
            return Math.min(...vector.map(Math.abs));
        } else {
            return Math.pow(
                vector.reduce((sum, val) => sum + Math.abs(val) ** order, 0),
                1 / order
            );
        }
    }

// 矩阵范数的实现（仅支持 Frobenius 范数）
    matrixNorm(matrix, order) {
        if (order === 'fro' || order === 2) {
            // Frobenius 范数：sqrt(ΣΣ |a_ij|^2)
            const sumSquares = matrix.reduce((total, row) => {
                return total + row.reduce((rowSum, val) => rowSum + val ** 2, 0);
            }, 0);
            return Math.sqrt(sumSquares);
        } else {
            throw new Error("Only Frobenius norm (order=2 or 'fro') is supported for matrices.");
        }
    }
}

///////////////////////////////////

//////////// 通用函数 //////////////

function sum(array) {
    return array.reduce((accumulator, currentValue) => accumulator + currentValue, 0);
}

function laplaceNoise(scale) {
    const U1 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内
    const U2 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内

    // 拉普拉斯噪声公式
    return 0 - scale * Math.sign(U1) * Math.log(1 - 2 * Math.abs(U2));
}

function addLaplaceNoise(data, epsilon) {
    const scale = 1 / epsilon;
    if(data instanceof Array) {
        return data.map((val) => val + this.laplaceNoise(scale));
    }
    else {
        return data + laplaceNoise(scale);
    }
}

function oldDiv(a, b) {
    return a / b;
}


function basic(items, f, debug = false) {
    // Step 1: Update error values for each item
    items.forEach(item => {
        item.error = f * item.q;
    });

    // Step 2: Find the maximum error value
    let maximum = Math.max(...items.map(item => item.error));

    // Step 3: Update error values based on the maximum error
    items.forEach(item => {
        item.error = Math.exp(item.error - maximum);
    });

    // Step 4: Generate a uniform random number and find the corresponding item
    let uniform = items.reduce((sum, item) => sum + item.error, 0) * Math.random();

    let selectedItem = null;
    for (let item of items) {
        uniform -= item.error;
        if (uniform <= 0) {
            selectedItem = item;
            break;
        }
    }
    if(selectedItem === null) {
        selectedItem = items[items.length-1]
    }

    return selectedItem;
}

// The run function
function ExpMechanismRun(items, eps, q_sens, debug = false) {
    // Call the basic function with the appropriate division for eps
    return basic(items, oldDiv(eps, 2.0 * q_sens), debug);
}

////////////////////////

//////////DPcube 函数//////////////

function GetsynData(x, gz, epsilon) {
    let l = x.length;
    let y = x.map(d => 0);

    let p = Math.floor(l / gz);
    for(let i=0;i<p;i++) {
        let nc = sum(x.slice(i*gz, (i+1)*gz))
        nc = addLaplaceNoise(nc, epsilon)
        for(let j=0;j<gz;j++) {
            y[i*gz+j] = nc*1.0/gz
        }
    }
    if(l % gz !== 0) {
        let nc = sum(x.slice(p*gz));
        nc = addLaplaceNoise(nc, epsilon)
        for(let j=0;j<(l-p*gz);j++) {
            y[p*gz+j] = nc*1.0/(1-p*gz)
        }
    }
    return y;
}

function bucketcost(X, l) {
    let p = [];
    let pp = [];
    for(let i=0;i<l+1;i++) {
        p.push(0);
        pp.push(0)
    }
    for(let i=0;i<l;i++) {
        p[i+1] = p[i] + X[i];
        pp[i+1] = pp[i] + X[i]**2;
    }
    return [p, pp]
}

function Compute(p,pp,left,right) {
    // this function used to compute the cost of bucket (left,right)
    let a1 = pp[right+1] - pp[left]
    let a2 = p[right+1] - p[left]

    return a1 - a2**2 * 1.0 / (right - left + 1)
}

function dpcube(epsilon,p,pp,rp,X2,left,right) {
    let len = right - left + 1;
    let bias = Compute(p,pp,left,right);
    let cur = bias + 1/epsilon;
    let flag = false;
    let pos = left;

    for(let k=left;k<right;k++) {
        let bias1 = Compute(p, pp, left, k);
        let bias2 = Compute(p, pp, k+1, right);
        if(bias1 + bias2 + 2 / epsilon < cur) {
            cur = bias1 + bias2 + 2 / epsilon;
            flag = true;
            pos = k;
        }
    }
    if(flag === true) {
        dpcube(epsilon,p,pp,rp,X2,left,pos);
        dpcube(epsilon,p,pp,rp,X2,pos+1,right);
    }
    else {
        let ncnt = addLaplaceNoise(rp[right+1], epsilon) - rp[left];
        let navg = ncnt / len;

        for(let i=left;i<right+1;i++) {
            X2[i] = navg
        }
    }

}
///////////////////////////////////////////

///////////////EFPA函数//////////////////
function rfft(vec) {
    // Perform the real FFT using a complex FFT implementation
    let tmp = sta_rfft(vec); // Replace with actual FFT implementation

    let coeffs = [];

    // First element is real, no imaginary part
    coeffs.push({ real: tmp[0], imaginary: 0 });

    let i = 1;
    while (i <= tmp.length - 2) {
        // Combine the real and imaginary parts as a complex number
        coeffs.push({
            real: tmp[i],
            imaginary: tmp[i + 1]
        });
        i += 2;
    }

    // If there's an odd number of coefficients, the last one is real
    if (i !== tmp.length) {
        coeffs.push({ real: tmp[i], imaginary: 0 });
    }

    return coeffs;
}

// Example FFT function: Replace this with a library like fft.js
function sta_rfft(signal) {
    const N = signal.length; // 信号长度
    const result = [];

    // 实现快速傅里叶变换的前半部分（实数FFT）
    for (let k = 0; k <= Math.floor(N / 2); k++) {
        let real = 0;
        let imag = 0;

        // 计算DFT的第k点
        for (let n = 0; n < N; n++) {
            const angle = (2 * Math.PI * k * n) / N;
            real += signal[n] * Math.cos(angle); // 实部
            imag -= signal[n] * Math.sin(angle); // 虚部
        }

        // 计算幅度（模值）
        if(imag != 0) {
            result.push(...[real, imag]);
        }
        else{
            result.push(real)
        }
    }

    return result;
}

function irfft(coeffs, size) {
    let tmp = [{'real': coeffs[0].real, 'imaginary': 0}];
    for(let c of coeffs.slice(1)) {
        tmp.push({'real': c.real, 'imaginary': c.imaginary})
    }
    if(size % 2 === 0) {
        tmp.splice(tmp.length-1, 1)
    }
    return sta_irfft(tmp, size);
}

function sta_irfft(freqData, n) {
// freqData: 输入频域复数数据 (仅正频率部分)
    // n: 可选参数，原始信号的长度

    const K = freqData.length; // 频域数据的长度
    const N = n || (K - 1) * 2; // 推导时间域信号的长度（如果未提供 n）

    // 创建完整频域（包含负频率部分）
    const fullFreqData = new Array(N).fill({ real: 0, imaginary: 0 });

    // 填充正频率部分
    for (let k = 0; k < K; k++) {
        fullFreqData[k] = freqData[k];
    }

    // 填充负频率部分（由正频率的共轭对称性推导）
    for (let k = 1; k <= K - 1; k++) {
        fullFreqData[N - k] = {
            real: freqData[k].real,
            imaginary: -freqData[k].imaginary, // 共轭对称
        };
    }

    // 计算时间域信号
    const timeData = new Array(N).fill(0);

    for (let t = 0; t < N; t++) {
        let sumReal = 0;

        for (let k = 0; k < N; k++) {
            const angle = (2 * Math.PI * k * t) / N;
            sumReal +=
                fullFreqData[k].real * Math.cos(angle) -
                fullFreqData[k].imaginary * Math.sin(angle);
        }

        timeData[t] = sumReal / N; // 归一化
    }

    return timeData;
}

function polarToRect(r, theta) {
    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta);
    return [ x, y ];
}

// Rectangular to Polar (cmath.rect equivalent)
function rectToPolar(x, y) {
    const r = Math.sqrt(x * x + y * y);   // Calculate the magnitude
    const theta = Math.atan2(y, x);        // Calculate the angle
    return [r, theta ];
}
////////////////////////////////////////////

/////////////////HB函数////////////////////
class HNode {
    constructor(start, end, count) {
        this.start = start;
        this.end = end;
        this.count = count;
        this.noisy = null;
        this.hbar = null;
        this.parent = null;
        this.children = [];
    }

    isLeaf() {
        return this.children.length === 0;
    }

    toString() {
        return `HNode(start: ${this.start}, end: ${this.end}) = (count=${this.count}, noisy=${this.noisy}, inferred=${this.hbar})`;
    }
}

class HTree {
    constructor(arity, leafCounts) {
        this.k = arity;
        let height = Math.ceil(Math.log(leafCounts.length) / Math.log(arity)) + 1;
        if (Math.pow(arity, height - 1) !== leafCounts.length) {
            throw new Error(`Invalid number of leaves, ${leafCounts.length}, must be power of ${arity}`);
        }

        // Build a complete tree of arity k
        let nodes = [];
        for (let i = 0; i < leafCounts.length; i++) {
            nodes.push(new HNode(i, i, leafCounts[i]));
        }

        while (nodes.length > 1) {
            let siblings = nodes.slice(0, this.k);
            nodes = nodes.slice(this.k);

            let total = siblings.reduce((sum, node) => sum + node.count, 0);
            let start = siblings[0].start;
            let end = siblings[siblings.length - 1].end;
            let parent = new HNode(start, end, total);

            siblings.forEach(node => this._addChild(parent, node));
            nodes.push(parent);
        }

        this.root = nodes[0];
        this.height = height;
    }

    toString() {
        return this.postOrderIter().map(node => node.toString()).join('\n');
    }

    inference() {
        let k = this.k;
        let nodes = [...this.postOrderIter(true)];

        // Bottom-up to compute z[v]
        nodes.forEach(([node, h]) => {
            if (node.isLeaf()) {
                node.hbar = node.noisy;
            } else {
                let alpha = Math.pow(k, h - 1);
                let a = ((k - 1) * alpha) * node.noisy;
                let total = node.children.reduce((sum, child) => sum + child.hbar, 0);
                node.totalZChildren = total;
                let b = (alpha - 1) * total;
                node.hbar = oldDiv(a + b, (k * alpha - 1));
            }
        });

        // Top-down to compute hbar[v]
        let leaves = new Array(Math.pow(k, this.height - 1)).fill(null);
        this.preOrderIter().forEach(node => {
            if (node === this.root) return;

            let parent = node.parent;
            let sumZ = parent.totalZChildren;
            node.hbar += oldDiv(parent.hbar - sumZ, k);

            if (node.isLeaf()) {
                if (leaves[node.start] !== null) {
                    throw new Error(`Leaf already filled at index ${node.start}`);
                }
                leaves[node.start] = node.hbar;
            }
        });

        // Check that all leaves are filled
        if (leaves.includes(null)) {
            throw new Error('Not all leaves have been filled');
        }

        return leaves;
    }

    postOrderIter(withHeight = false) {
        let stack = [[this.root, 0, this.height]];
        let result = [];
        while (stack.length) {
            let [node, numPops, height] = stack.pop();
            if (node.isLeaf() || numPops === this.k) {
                result.push(withHeight ? [node, height] : node);
            } else {
                stack.push([node, numPops + 1, height]);
                stack.push([node.children[numPops], 0, height - 1]);
            }
        }
        return result;
    }

    preOrderIter() {
        let stack = [[this.root, this.height]];
        let result = [];
        while (stack.length) {
            let [node, height] = stack.pop();
            result.push(node);
            node.children.forEach(child => stack.push([child, height - 1]));
        }
        return result;
    }

    _addChild(parent, node) {
        parent.children.push(node);
        node.parent = parent;
    }
}

function variance(N, b) {
    // Calculate height h using logarithm base b
    const h = Math.ceil(Math.log(N) / Math.log(b));  // Math.log() 默认是自然对数
    return ((b - 1) * Math.pow(h, 3)) - ((2 * (b + 1) * Math.pow(h, 2)) / 3);
}

// Function to find the best branching factor
function findBestBranching(N) {
    let minV = Infinity;
    let minB = null;

    for (let b = 2; b <= N; b++) {
        const v = variance(N, b);
        if (v < minV) {
            minV = v;
            minB = b;
        }
    }
    return minB;
}

////////////////////////////////////////////


//////////////MWEM函数/////////////////////
function exponentialMechanism(x, hatx, Q, epsilon) {
    let diffx = x.map((d, i) => d-hatx[i]);

    let error = Q.map(q => Math.abs(diffx[q[0]]));

    let merr = Math.max(...error);

    const prob = error.map((err, index) =>
        Math.exp(epsilon * (err - merr) / 2.0)
    );

    let sample = Math.random() * sum(prob);

    for(let c=0;c<prob.length;c++) {
        sample -= prob[c]
        if(sample <= 0) {
            return c;
        }
    }
    return prob.length - 1;
}

function update(hatx, q, est) {
    let total = sum(hatx);
    let error = est - hatx[q[0]]; // difference between query ans on current estimated data and the observed answer

    let q1 = hatx.map((d, i) => i===q[0] ? 1 : 0); // transform a query object into a nd array

    let tmp = q1.map(d => Math.exp(d*error/(2.0 * total)));
    hatx = hatx.map((d, i) => d * tmp[i]);
    let hatx_sum = sum(hatx)
    hatx = hatx.map((d) => d * total / hatx_sum);
    return hatx
}

////////////////////////////////////////////


/////////////////PHP////////////////////
class PrivItem {
    constructor(q, id) {
        this.q = q;
        this.id = id;
        this.error = undefined;
    }
}

class Bin {
    constructor(count, id, interior = false){

        this.count = count
        this.noisy_count = this.count
        this.id = id
        this.interior = interior
    }
}

class Cluster {
    constructor(bins, b_count, level = 1, do_update = true) {
        this.bins = bins;
        this.level = level
        this.b = b_count
        this.ready = false
        this.error = undefined
        this.noisy_centroid = undefined

        if(do_update && bins.length > 0){
            this.update_error()
        }
    }

    update_error() {
        let noisy_centroid = this.noisy_centroid = sum(this.noisy_counts()) / this.bins.length;
        this.error = sum(this.bins.map(d => Math.abs(d.noisy_count - noisy_centroid))) + this.b;
    }

    perturb() {
        let bin_len = this.bins.length;
        let real_centroid = sum(this.real_counts()) / bin_len;
        let noisy_val = Math.max(0, real_centroid + addLaplaceNoise(0, 1/this.b) / bin_len);
        for(let i =0;i<bin_len;i++) {
            this.bins[i].noisy_count = noisy_val;
        }
    }

    real_counts() {
        return this.bins.map(d => d.count);
    }

    noisy_counts() {
        return this.bins.map(d => d.noisy_count);
    }

    split(pos) {
        let c1 = new Cluster(this.bins.slice(0, pos), this.b, this.level + 1);
        let c2 = new Cluster(this.bins.slice(pos, this.bins.length), this.b, this.level + 1)
        return [c1, c2]
    }

}

function l1_mean(x, start, end) {
    let result = 0.0;
    for (let i = start; i < end; i++) {
        result += x[i];
    }
    result /= (end - start);
    return result;
}

function l1_distance(vec, start, end, avg) {
    let dist = 0.0;
    for (let i = start; i < end; i++) {
        dist += Math.abs(vec[i] - avg);
    }
    return dist;
}

function clusterSplit(list, pos, size) {
    const ret = {
        c1: 0,
        c2: 0,
        error: 0
    };

    ret.c1 = l1_mean(list, 0, pos);
    ret.c2 = l1_mean(list, pos, size);
    ret.error = l1_distance(list, 0, pos, ret.c1) + l1_distance(list, pos, size, ret.c2);

    return [ret.error, ret.c1, ret.c2];
}

function clustersplit(data) {
    let size = data.length;
    let ret = [];
    for(let pos=1;pos<size;pos++) {
        const result = clusterSplit(data, pos, size);
        ret.push(result);
    }
    return ret;
}


function split(clusters, eps_cluster, max_depth) {
    let err = sum(clusters.map(d => d.error));
    let priv_items = [new PrivItem(-err,[0, 0])]
    let cur_cluster;
    for(let cluster of clusters) {
        if(! cluster.ready) {
            cur_cluster = cluster;
            break
        }
    }
    if (cur_cluster === undefined) {
        cur_cluster = clusters[clusters.length-1];
    }
    let split_errors = clustersplit(cur_cluster.noisy_counts());
    for(let i=0;i<split_errors.length;i++) {
        priv_items.push(new PrivItem(-err+cur_cluster.error-split_errors[i][0]-2*cur_cluster.b, [cur_cluster, i+1]))
    }
    // let ttl = []
    // for(let i=0;i<10000;i++) {
    let item = ExpMechanismRun(priv_items, (eps_cluster * 0.5) / max_depth, 2 * 1)
        // ttl.push(priv_items.indexOf(item));
    // }
    // console.log(countElements(ttl));


    let old_cluster = cur_cluster;
    let cluster = item.id[0];
    if(cluster === 0) {
        old_cluster.ready = true;
        return false;
    }
    else {
        let delete_index = clusters.indexOf(cluster);
        clusters.splice(delete_index, 1);
        let children = cluster.split(item.id[1]);
        for(let c of children) {
            if(c.length === 1 || c.level === max_depth) {
                c.ready = true;
            }
        }
        for(let child of children) {
            clusters.push(child);
        }
        return true;
    }
}

function topDown(cluster, priv_items, eps_cluster, max_depth) {
    let max_cl_num = 200;
    let to_process = [cluster];
    let n = cluster.bins.length;
    let err;
    while(to_process.length < n && to_process.length <= max_cl_num) {
        let c = split(to_process, eps_cluster, max_depth);
        if(c === false) {
            if(to_process.some(c => !c.ready)) {
                err = sum(to_process.map(d => d.error));
                priv_items.push(new PrivItem(-err, to_process));
                continue
            }
            else {
                break;
            }
        }
        err = sum(to_process.map(d => d.error))
        priv_items.push(new PrivItem(-err, to_process));
    }

}

/////////////////////////////////////////////

class DAWA {
    constructor(ratio=0.50) {
        this.ratio = ratio;
    }

    workload_reform(Q0, partition, n) {
        /**
         * Reform a workload Q0 into Q with a given partition,
         * and output Q^TQ
         *
         * maxBlockSize - the max number of rows to be materialized
         *                when computing Q^TQ. Set to n if omitted.
         */

        n = partition[partition.length - 1][1] + 1;
        const n2 = partition.length;
        let QtQ = Array.from({ length: n2 }, () => Array(n2).fill(0));

        const maxBlockSize = this._maxBlockSize || n;

        const cnum = Array.from({ length: Math.ceil(Q0.length / maxBlockSize) }, (_, i) => i * maxBlockSize);

        for (let c0 of cnum) {
            const nrow = Math.min(Q0.length - c0, maxBlockSize);
            let Q0mat = Array.from({ length: nrow }, () => Array(n).fill(0));

            for (let c = 0; c < nrow; c++) {
                let qRange = Q0[c + c0]
                let lb = qRange[0];
                let ub = qRange[1];
                let wgt = 1;
                for (let i = lb; i <= ub; i++) {
                    Q0mat[c][i] = wgt;
                }
            }

            let Qmat = Array.from({ length: nrow }, () => Array(n2).fill(0));
            for (let c = 0; c < n2; c++) {
                const [lb, rb] = partition[c];
                for (let r = 0; r < nrow; r++) {
                    Qmat[r][c] = Q0mat[r].slice(lb, rb + 1).reduce((a, b) => a + b, 0) / (rb - lb + 1);
                }
            }

            const QmatT = Qmat[0].map((_, colIndex) => Qmat.map(row => row[colIndex]));
            const QmatTQmat = QmatT.map(row => Qmat[0].map((_, colIndex) => row.reduce((sum, value, rowIndex) => sum + value * Qmat[rowIndex][colIndex], 0)));

            QtQ = QtQ.map((row, i) => row.map((val, j) => val + QmatTQmat[i][j]));
        }

        return QtQ;
    }


    Compute_partition(data, epsilon, ratio) {
        let n = data.length;
        let hist = L1partition_approx([], n+1, data, n, epsilon, ratio);
        let histLen = hist.length;
        let hatx = data.map(d => 0);
        let rb = n;

        let gethist = true;
        if(gethist) {
            let bucks = [];
            for(let lb of hist.slice(1)){
                bucks.unshift([lb, rb-1]);
                rb = lb;
                if(lb === 0) {
                    break;
                }
            }
            return bucks;
        }


    }

    dataset_reform(x, partition) {
        return partition.map(d => sum(x.slice(d[0], d[1]+1)))
    }

    rebuild(partition, counts, n) {
        let estx = [];
        for(let i=0;i<n;i++) {
            estx.push(0);
        }
        let n2 = counts.length;
        for(let c=0;c<n2;c++) {
            let [lb, rb] = partition[c];
            for(let i=lb;i<=rb;i++) {
                estx[i] = counts[c] / (rb - lb + 1)
            }
        }
        return estx;
    }

    execute(Q, data, epsilon) {
        let n = data.length;
        let eps1 = epsilon * this.ratio;
        let partition = this.Compute_partition(data, eps1, this.ratio);
        let eps2 = (1-this.ratio) * epsilon;

        let wr = this.workload_reform(Q, partition, n);
        let dr = this.dataset_reform(data, partition);

        let counts = new greedyH_engine().Run(wr, dr, eps2);
        return this.rebuild(partition, counts, n);
    }
}

class AHP {
    constructor() {
    }

    // Laplace noise generator
    laplaceNoise(scale) {
        const U1 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内
        const U2 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内

        // 拉普拉斯噪声公式
        return 0 - scale * Math.sign(U1) * Math.log(1 - 2 * Math.abs(U2));
    }

    // Threshold function
    threshold(x, n, eta, eps1) {
        const cutoff = (eta * Math.log(n)) / eps1;
        return x.map((val) => (val <= cutoff ? 0 : val));
    }

    // Add Laplace noise to data
    addLaplaceNoise(data, epsilon) {
        const scale = 1 / epsilon;
        return data.map((val) => val + this.laplaceNoise(scale));
    }

    // Greedy clustering
    greedyCluster(data, epsilon) {
        const n = data.length;
        const twoEpsSqr = 2.0 / (epsilon * epsilon);
        const clusters = [];
        let i = 0; // current cluster start
        let j = 1; // potential cluster end

        const P = this.prefixSum(data); // prefix sum array
        const PP = this.prefixSum(data.map((val) => val * val)); // prefix sum of squares

        let lastErr = this.error(P, PP, i, j - 1, twoEpsSqr);
        while (j < n) {
            const nowErr = this.error(P, PP, i, j, twoEpsSqr);
            if (nowErr >= lastErr + this.errorStar(data[j], P, j, n, twoEpsSqr)) {
                clusters.push([i, j - 1]);
                i = j;
                lastErr = this.error(P, PP, i, j, twoEpsSqr);
            } else {
                lastErr = nowErr;
            }
            j++;
        }

        clusters.push([i, j - 1]); // Add last cluster
        return clusters;
    }

    // Prefix sum array
    prefixSum(data) {
        const P = [];
        P[0] = data[0];
        for (let i = 1; i < data.length; i++) {
            P[i] = P[i - 1] + data[i];
        }
        return P;
    }

    // Compute clustering error
    error(P, PP, i, j, twoEpsSqr) {
        const length = j - i + 1;
        const ss = PP[j] - (i > 0 ? PP[i - 1] : 0);
        const avg = (P[j] - (i > 0 ? P[i - 1] : 0)) / length;
        const sse = ss - length * avg * avg;
        return sse + twoEpsSqr / length;
    }

    // Star error computation
    errorStar(x_j, P, j, n, twoEpsSqr) {
        let length = 1;
        let C_jl = P[j] - (j > 0 ? P[j - 1] : 0);
        let error1 = (x_j - C_jl) ** 2;
        let error2 = twoEpsSqr;
        let minError = error1 + error2;

        const bound = twoEpsSqr / (n - j + 1) ** 2;

        for (let l = j + 1; l < n; l++) {
            length++;
            C_jl = (P[l] - P[j - 1]) / length;
            error1 = (x_j - C_jl) ** 2;
            error2 = twoEpsSqr / length ** 2;

            if (error1 - minError >= bound) break; // Early termination

            minError = Math.min(minError, error1 + error2);
        }

        return minError;
    }

    // Main AHP algorithm
    execute(data, epsilon, ratio, eta) {
        if (!Array.isArray(data) || data.length === 0) throw new Error("Data must be a non-empty array");

        const eps1 = epsilon * ratio;
        const eps2 = epsilon * (1 - ratio);
        const n = data.length;

        // Step 2: Add noise
        let noisyData = this.addLaplaceNoise(data, eps1);

        // Step 3: Threshold
        noisyData = this.threshold(noisyData, n, eta, eps1);

        // Step 4: Sort
        const originalIndexes = noisyData.map((_, idx) => idx);
        noisyData = noisyData
            .map((val, idx) => [val, idx])
            .sort((a, b) => a[0] - b[0]);

        // Keep track of original indexes
        const sortedIndexes = noisyData.map(([, idx]) => idx);
        noisyData = noisyData.map(([val]) => val);

        // Step 5: Cluster
        const clusters = this.greedyCluster(noisyData, eps2);

        // Step 6-9: Add noise to groups and rebuild data
        const finalData = new Array(n).fill(0);
        for (const [start, end] of clusters) {
            const groupIndexes = sortedIndexes.slice(start, end + 1);
            const groupSize = end - start + 1;
            const groupSum = groupIndexes.reduce((sum, idx) => sum + data[idx], 0);
            const avg = (groupSum + this.laplaceNoise(1 / eps2)) / groupSize;

            for (const idx of groupIndexes) {
                finalData[idx] = avg;
            }
        }

        return finalData;
    }
}
function DPcube(x,epsilon) {
    let gz = 11;
    let alpha = 0.5;
    let l = x.length;
    let X1 = GetsynData(x, gz, alpha*epsilon)
    let X2 = x.map(d => 0);
    let [rp, rpp] = bucketcost(x,l);
    let [p, pp] = bucketcost(X1,l);
    dpcube((1-alpha)*epsilon,p,pp,rp,X2,0,l-1);
    return X2;
}

function EFPA(data, l2_sens, eps) {
    let coeffs = rfft(data)

    let n = coeffs.length;
    let eps_2;
    let eps_1 = eps_2 = eps * 0.5
    let s = coeffs[0]['real'] ** 2;
    for(let i=1;i<n-1;i++) {
        s += 2 * (coeffs[i]['real'] ** 2 + coeffs[i]['imaginary'] ** 2)
    }
    if(data.length % 2 === 0) {
        s += (coeffs[n-1]['real'] ** 2 + coeffs[n-1]['imaginary'] ** 2)
    }
    else {
        s += 2 * (coeffs[n-1]['real'] ** 2 + coeffs[n-1]['imaginary'] ** 2)
    }

    // DC coeff
    let kept = 1
    let d = coeffs[0]['real'] ** 2;
    let sum = Math.sqrt(s - d) + Math.sqrt(2) *  kept * (l2_sens / eps_2)
    let priv_items = [{'q': -sum, 'id': [0, kept]}]

    // Other coeffs except the last one
    for (let i=1;i<n-1;i++){
        kept += 2
        d += 2 * (coeffs[i]['real'] ** 2 + coeffs[i]['imaginary'] ** 2)
        sum = Math.sqrt(s - d) + Math.sqrt(2) * kept * (l2_sens / eps_2)
        // sum = sqrt(sum) * sqrt(kept)
        priv_items.push({'q': -sum, 'id': [i, kept]})
    }

    // last coeff needs special consideration depending len(data) is even or odd
    if(data.length % 2 === 0) {
        kept += 1
        d += (coeffs[n-1]['real'] ** 2 + coeffs[n-1]['imaginary'] ** 2)
    }
    else {
        kept += 2
        d += 2 * (coeffs[n-1]['real'] ** 2 + coeffs[n-1]['imaginary'] ** 2)
    }
    sum = Math.sqrt(s - d) + Math.sqrt(2) *  kept * (l2_sens / eps_2)
    priv_items.push({'q': -sum, 'id': [n, kept]})

    // maximal kept coeffs is upper bounded by the length data vector
    let item = ExpMechanismRun(priv_items, eps_1, l2_sens)

    let lamb = Math.sqrt(item.id[1]) * l2_sens / eps_2;
    let k = item.id[0] + 1
    for(let j=0;j<n;j++) {
        if (j < k) {
            let [magn, phi] = rectToPolar(coeffs[j]['real'], coeffs[j]['imaginary'])
            let temp = polarToRect( addLaplaceNoise(magn, lamb), phi)
            coeffs[j] = {'real': temp[0], 'imaginary': temp[1]};
        }
        else {
            coeffs[j] = {'real': 0, 'imaginary': 0};
        }
    }

    return irfft(coeffs, data.length);
}

function HB(x, epsilon) {
    let n = x.length;
    let b = findBestBranching(n)
    let targetN = Math.pow(b, Math.ceil(Math.log(n) / Math.log(b)));

    if (n < targetN) {
        // Pad x with 0s to make its length a power of b
        while (x.length < targetN) {
            x.push(0);
        }
    }

    // Assuming you have a HTree implementation or class in JavaScript
    let H = new HTree(b, x);

    // Add noise to the tree
    epsilon = epsilon / H.height;  // Uniform allocation
    H.postOrderIter().forEach(node => {
        node.noisy = addLaplaceNoise(node.count, epsilon)
    });

    let estX = H.inference();
    return estX.slice(0, n); // Truncate any padded zeros
}

function Identity(data, epsilon, sensitivity = 1) {
    return data.map(value => {
        const U1 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内
        const U2 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内

        // 拉普拉斯噪声公式
        const laplaceNoise = 0 - sensitivity/epsilon * Math.sign(U1) * Math.log(1 - 2 * Math.abs(U2));
        return value + laplaceNoise;
    });
}


function MWEM(Q, x, epsilon) {
    let Q1 = Q // leave Q as it is for future evaluation
    let ratio = 0.5
    // here we assume the total count is known
    // create uniform estimate based on total count
    // 使用 reduce 方法求和
    let hatx = x.map(d => sum(x) / x.length)
    let nrounds = 10;
    let selepsilon = epsilon * ratio;
    let queryepsilon = epsilon - selepsilon;

    // selected queries will be removed from Q, added to list of estimated queries
    let estQ = []
    for (let c=0;c < nrounds;c++) {
        let i = exponentialMechanism(x, hatx, Q1, selepsilon/nrounds)
        let q = Q1[i]
        // if(q === undefined) {
        //     console.log('xxxx')
        // }
        Q1.splice(i, 1)
        let sens = 1.0; // 简化处理，因为我们压根不需要负载
        let est = addLaplaceNoise(x[q[0]], queryepsilon / (sens * nrounds))
        estQ.push([q, est])
        hatx = update(hatx, q, est)
    }

    return hatx
}


function PHP(x, epsilon) {
    let bins = x.map((d, i) => new Bin(d, i));
    let ratio = 0.5;
    let sensitivity = 1;
    let eps_cluster = ratio * epsilon;
    let eps_count = (1-ratio)*epsilon;
    let cluster = new Cluster(bins, 1/eps_count);
    let max_depth = Math.floor(Math.log2(x.length));
    let priv_items = [new PrivItem(-cluster.error, [cluster])];
    topDown(cluster, priv_items, eps_cluster, max_depth);

    let clusters = ExpMechanismRun(priv_items, eps_cluster*0.5, 2 * sensitivity).id;
    let sorted_clusters = clusters.sort((a, b) => a.noisy_centroid - b.noisy_centroid);
    for (let cluster of sorted_clusters) {
        cluster.update_error()
        cluster.perturb()
    }
    let sorted_bin = bins.sort((a, b) => a.id - b.id)
    return sorted_bin.map(d => d.noisy_count)
}

class PriveletEngine {
    constructor(shortName = "Privelet") {
        this.shortName = shortName;
    }

    _wave(x, m) {
        // Compute the wavelet parameters of dataset x with size 2^m
        let y = x.slice();  // Copy x
        let n = x.length;
        for (let c = 0; c < m; c++) {
            let newY = [];
            for (let i = 0; i < n; i += 2) {
                newY.push(y[i] + y[i + 1]);
            }
            for (let i = 0; i < n; i += 2) {
                newY.push(y[i] - y[i + 1]);
            }
            for(let i =0;i<n;i++) {
                y[i] = newY[i]
            }
            n = n / 2;
        }
        return y;
    }

    _dewave(y, m) {
        // Compute the original dataset from wavelet parameters y with size 2^m
        let x = y.slice();  // Copy y
        let n = 2;
        let halfN = 1;
        for (let c = 0; c < m; c++) {
            let temp = x.slice()
            for (let i = 0; i < halfN; i++) {
                x[2 * i] = (temp[i] + temp[halfN + i]) / 2;
                x[2 * i + 1] = (temp[i] - temp[halfN + i]) / 2;
            }
            n *= 2;
            halfN *= 2;
        }
        return x;
    }

    laplaceNoise(scale) {
        const U1 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内
        const U2 = Math.random() - 0.5;  // 均匀分布在 [-0.5, 0.5] 范围内

        // 拉普拉斯噪声公式
        return 0 - scale * Math.sign(U1) * Math.log(1 - 2 * Math.abs(U2));
    }

    // Add Laplace noise to data
    addLaplaceNoise(data, epsilon) {
        const scale = 1 / epsilon;
        return data.map((val) => val + this.laplaceNoise(scale));
    }
    execute(x, epsilon) {
        if (x.length === 0) {
            throw new Error(`${this.constructor.name} is defined for 1D data only`);
        }

        let n = x.length;
        if (n <= 16) {
            // Don't convert to wavelet parameters for small domains
            return this.addLaplaceNoise(x, epsilon);
        } else {
            let m = Math.ceil(Math.log(n) / Math.log(2));
            let x1 = new Array(Math.pow(2, m)).fill(0);
            for (let i = 0; i < n; i++) {
                x1[i] = x[i];
            }
            let y1 = this._wave(x1, m);
            y1 = this.addLaplaceNoise(y1, epsilon/(m+1.0))
            return this._dewave(y1, m).slice(0, n);
        }
    }
}