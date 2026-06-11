import importlib
import json
import math
import time
from collections import Counter, defaultdict
from math import sqrt

import numpy as np
import pandas as pd
from graphviz import Digraph
from scipy.ndimage import gaussian_filter1d
from scipy.signal import savgol_filter

import metrics_utils

class MyJSONEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.integer):
            return int(obj)
        if isinstance(obj, np.floating):
            return float(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super(MyJSONEncoder, self).default(obj)


class DecisionTree:
    def __init__(self, version, metric, dt_algorithm, metric_type, epsilon, max_depth=50, min_samples_split=1, min_percent=0.9):
        self.algorithm_list = ['DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']
        self.dt_algorithm = dt_algorithm
        self.max_depth = max_depth
        self.min_samples_split = min_samples_split
        self.error_cache = {}
        self.tree = None
        self.metric = metric
        self.metric_type = metric_type
        self.min_percent = min_percent
        self.sita = 0.25
        self.fraction_cache = {}

        # 读取 error_data
        with open(f'DELPHI_data/{version}_{metric}_{round(epsilon, 2)}_DELPHI_data.json', 'r') as f:
            self.error_data = json.load(f)
            # algorithm——list = ["moving_average", "exponential_smoothing", "gaussian_smoothing", "savitzky_golay"]
            # self.error_data = self.smooth_json_data(self.error_data, smooth_algorithm="moving_average")

            # 执行不同平滑算法

    def smooth_data(self, data, algorithm="moving_average", **kwargs):
        """
        根据输入选择相应的平滑算法。

        Parameters:
        - data: 输入的数值列表
        - algorithm: 平滑算法类型，支持 ["moving_average", "exponential_smoothing", "gaussian_smoothing", "savitzky_golay"]
        - kwargs: 算法的额外参数，例如移动平均的 window_size，指数平滑的 alpha，等

        Returns:
        - smoothed_data: 平滑后的数据
        """
        if algorithm == "moving_average":
            window_size = kwargs.get("window_size", 3)
            smoothed_data = np.convolve(data, np.ones(window_size) / window_size, mode='same')

        elif algorithm == "exponential_smoothing":
            alpha = kwargs.get("alpha", 0.2)
            smoothed_data = pd.Series(data).ewm(alpha=alpha).mean()

        elif algorithm == "gaussian_smoothing":
            sigma = kwargs.get("sigma", 1)
            smoothed_data = gaussian_filter1d(data, sigma=sigma, mode='nearest')

        elif algorithm == "savitzky_golay":
            window_length = kwargs.get("window_length", 5)
            polyorder = kwargs.get("polyorder", 2)
            smoothed_data = savgol_filter(data, window_length=window_length, polyorder=polyorder, mode='nearest')

        else:
            raise ValueError(
                "Unsupported algorithm type. Choose from ['moving_average', 'exponential_smoothing', 'gaussian_smoothing', 'savitzky_golay']")

        # 强制保持单调性
        return self.enforce_monotonicity(smoothed_data)

    def enforce_monotonicity(self, data):
        """
        强制保证数据单调递增或递减的函数。

        Parameters:
        - data: 输入的数值列表

        Returns:
        - monotonic_data: 保持单调性的平滑数据
        """
        # 对于单调递增，确保每个值都大于等于前一个值
        for i in range(1, len(data)):
            if data[i] < data[i - 1]:
                data[i] = data[i - 1]  # 修复破坏单调性的值

        # 对于单调递减，确保每个值都小于等于前一个值
        for i in range(1, len(data)):
            if data[i] > data[i - 1]:
                data[i] = data[i - 1]  # 修复破坏单调性的值

        return data

    def smooth_json_data(self, json_data, smooth_algorithm="exponential_smoothing", **kwargs):
        algorithm_list = self.algorithm_list
        data_length = len(json_data["0.01"]["DAWA"])
        keys = list(json_data.keys())
        for algorithm in algorithm_list:
            for i in range(data_length):
                raw_data = list(map(lambda x: json_data[x][algorithm][i], keys))
                smooth_data = self.smooth_data(raw_data, smooth_algorithm, **kwargs)
                for j, key in enumerate(keys):
                    json_data[key][algorithm][i] = smooth_data[j]

        return json_data

    def fit(self, X, raw_data, epsilon):
        # 开始在根节点调用递归构建函数
        start = time.time()
        scope_scope = [0.1, 1.0]
        self.tree = self._build_tree(X, raw_data, np.array(range(len(raw_data))), 0, [epsilon,epsilon], scope_scope)
        end = time.time()
        print(f"计算的时间为 {end-start}s")
    def _build_tree(self, X, raw_data, data_indices, depth, epsilon_division, scope_scope):
        epsilon_division[0] = round(epsilon_division[0], 2)
        epsilon_division[1] = round(epsilon_division[1], 2)
        if len(data_indices) == 1 and data_indices[0] == 3 and epsilon_division[0] == epsilon_division[1]:
            print('xxxxxxxx')
        epsilonLen = len(np.arange(epsilon_division[0], round(epsilon_division[1]+0.01, 2), 0.01))
        if epsilonLen == 0:
            return None
        trip = False
        if depth > 10 or len(raw_data) == 1 and epsilon_division[0]==epsilon_division[1]:
            trip = True
        num_samples, num_features = X.shape
        features = X.columns.values
        # 检查停止条件
        # if len(data_indices) == 2 and data_indices[0] == 22 and data_indices[1] == 31:
        #     print('xxx')
        if trip:
            [leaf_best_algorithm, leaf_FoBA, BAL, regret_list, weighted_ranks] = self._fraction_of_best_algorithm(data_indices, epsilon_division, scope_scope)
            if leaf_best_algorithm is None:
                return None
            if not trip and sum(leaf_FoBA) == 2:
                print('xxx')
                if len(BAL) > 1:
                    print('xxx')
            return {
                'best_algorithm': BAL,
                'FoBA': max(leaf_FoBA)/sum(leaf_FoBA),
                'FoBA_list': leaf_FoBA,
                'num': sum(leaf_FoBA),
                'weighted_ranks': weighted_ranks
            }
        # if data_indices[0] == 22 and data_indices[1] == 31 and len(data_indices) == 2:
        #     print('xxx')

        # 初始化最优特征、分割点和最小不纯度
        best_feature, best_split, max_impurity = None, None, -float('inf')

        # 遍历每个特征寻找最优分割
        final_best_algorithm = None
        final_FoBA = None
        final_FoBA_list = None
        s_time = 0
        tt_time = 0
        final_best_algorithm_list = None
        final_weighted_ranks = {}

        tt_start_time = time.time()
        abs_left_right = len(raw_data)
        for featureIdx in range(num_features):
            feature = features[featureIdx]
            values = np.unique(X[feature])
            for split in values:
                # 计算该分割点的加权节点不纯度
                split = split
                left_data = raw_data[X[feature] <= split]
                left_indices = data_indices[X[feature] <= split]
                right_data = raw_data[X[feature] > split]
                right_indices = data_indices[X[feature] > split]
                if len(right_data) == 0 or len(left_data) == 0:
                    continue
                s_start_time = time.time()
                best_algorithm, best_algorithm_list, FoBA, FoBAList, NUM, impurity, weighted_ranks = self._weighted_impurity(data_indices, left_indices, right_indices, epsilon_division, scope_scope)
                if best_algorithm is None:
                    return None
                s_end_time = time.time()
                s_time += s_end_time - s_start_time

                # 如果不纯度更低，则更新最优分割点
                if impurity > max_impurity:
                    final_FoBA = FoBA
                    final_FoBA_list = FoBAList
                    final_best_algorithm = best_algorithm
                    final_best_algorithm_list = best_algorithm_list
                    max_impurity = impurity
                    best_feature, best_split = feature, split
                    final_weighted_ranks = weighted_ranks
                elif impurity == max_impurity:
                    left_indices_bool = X[best_feature] <= best_split
                    left_indices = data_indices[left_indices_bool]
                    right_indices_bool = X[best_feature] > best_split
                    right_indices = data_indices[right_indices_bool]
                    cur_abs_left_right = abs(len(left_indices) - len(right_indices))
                    if cur_abs_left_right < abs_left_right:
                        abs_left_right = cur_abs_left_right
                        final_FoBA = FoBA
                        final_FoBA_list = FoBAList
                        final_best_algorithm = best_algorithm
                        final_best_algorithm_list = best_algorithm_list
                        max_impurity = impurity
                        best_feature, best_split = feature, split
                        final_weighted_ranks = weighted_ranks

        tt_end_time = time.time()
        tt_time += tt_end_time - tt_start_time
        print(tt_time, s_time)
        cur_epsilon_gap = 1.0
        # epsilon 划分
        if round(epsilon_division[1]-epsilon_division[0], 2) >= 0.01:
            for epsilon in np.arange(round(epsilon_division[0]+0.01, 2), round(epsilon_division[1]+0.01, 2), 0.01):
                if round(epsilon, 2) > round(epsilon_division[1], 2):
                    continue
                best_algorithm, best_algorithm_list, FoBA, FoBAList, NUM, impurity, weighted_ranks = self._weighted_impurity(data_indices,
                                                                              data_indices, data_indices, [epsilon_division[0], epsilon, epsilon_division[1]], scope_scope)
                if best_algorithm is None:
                    return None
                # 如果不纯度更低，则更新最优分割点
                if impurity > max_impurity:
                    final_FoBA = FoBA
                    final_best_algorithm = best_algorithm
                    final_FoBA_list = FoBAList
                    final_best_algorithm_list = best_algorithm_list
                    max_impurity = impurity
                    best_feature, best_split = 'epsilon', epsilon
                    final_weighted_ranks = weighted_ranks
                elif impurity == max_impurity:
                    if (epsilon_division[1]+epsilon_division[0])/2-epsilon < cur_epsilon_gap:
                        cur_epsilon_gap = (epsilon_division[1]+epsilon_division[0])/2-epsilon
                        final_FoBA = FoBA
                        final_best_algorithm = best_algorithm
                        final_FoBA_list = FoBAList
                        final_best_algorithm_list = best_algorithm_list
                        max_impurity = impurity
                        best_feature, best_split = 'epsilon', epsilon
                        final_weighted_ranks = weighted_ranks

        #　scope划分
        if self.metric_type == 'T':
            if scope_scope[-1]-scope_scope[0] >= 0.1:
                for scope in np.arange(round(scope_scope[0], 1), round(scope_scope[1]+0.1, 1), 0.1):
                    best_algorithm, best_algorithm_list, FoBA, FoBAList, NUM, impurity, weighted_ranks = self._weighted_impurity(data_indices,
                                                                                  data_indices, data_indices, epsilon_division, [scope_scope[0], scope, scope_scope[1]])
                    if best_algorithm is None:
                        return None
                    # 如果不纯度更低，则更新最优分割点
                    if impurity > max_impurity:
                        final_FoBA = FoBA
                        final_best_algorithm = best_algorithm
                        final_FoBA_list = FoBAList
                        final_best_algorithm_list = best_algorithm_list
                        max_impurity = impurity
                        best_feature, best_split = 'scope', scope
                        final_weighted_ranks = weighted_ranks


        # 如果纯度达到最低标准，则结束
        if final_FoBA is None:
            return None
        if final_FoBA > 0.7:
            return {
                'best_algorithm': final_best_algorithm_list,
                'FoBA': final_FoBA,
                'FoBA_list': final_FoBA_list,
                'num': NUM,
                'weighted_ranks': final_weighted_ranks
            }

        # 创建分割后的子树
        if best_feature == 'epsilon':
            left_child = self._build_tree(X, raw_data, data_indices, depth + 1, [epsilon_division[0], round(best_split-0.01, 2)], scope_scope)
            right_child = self._build_tree(X, raw_data, data_indices, depth + 1, [best_split, epsilon_division[1]], scope_scope)
        elif best_feature == 'scope':
            left_child = self._build_tree(X, raw_data, data_indices, depth + 1, epsilon_division, [scope_scope[0], round(best_split-0.1, 1)])
            right_child = self._build_tree(X, raw_data, data_indices, depth + 1, epsilon_division, [best_split, scope_scope[1]])
        else:
            left_indices_bool = X[best_feature] <= best_split
            left_indices = data_indices[left_indices_bool]
            right_indices_bool = X[best_feature] > best_split
            right_indices = data_indices[right_indices_bool]
            left_child = self._build_tree(X[left_indices_bool], raw_data[left_indices_bool], left_indices, depth + 1, epsilon_division, scope_scope)
            right_child = self._build_tree(X[right_indices_bool], raw_data[right_indices_bool], right_indices, depth + 1, epsilon_division, scope_scope)

        # 返回当前节点的字典结构
        return {
            'best_algorithm': final_best_algorithm,
            'FoBA': final_FoBA,
            'FoBA_list': final_FoBA_list,
            "feature": best_feature,
            "split": best_split,
            'num': len(raw_data),
            "left": left_child,
            "right": right_child,
            'weighted_ranks': final_weighted_ranks
        }

    def _weighted_impurity(self, data_indices, left_indices, right_indices, epsilon_division, scope_division):
        if len(epsilon_division) == 2:
            cur_epsilon_scope = left_epsilon_scope = right_epsilon_scope = epsilon_division
        else:
            cur_epsilon_scope = [epsilon_division[0], epsilon_division[2]]
            left_epsilon_scope = [epsilon_division[0], round(epsilon_division[1]-0.01, 2)]
            right_epsilon_scope = [round(epsilon_division[1], 2), epsilon_division[2]]

        if len(scope_division) == 2:
            cur_scope_scope = left_scope_scope = right_scope_scope = scope_division
        else:
            cur_scope_scope = [scope_division[0], scope_division[2]]
            left_scope_scope = [scope_division[0], scope_division[1]]
            right_scope_scope = [round(scope_division[1]+0.1, 1), scope_division[2]]



        [best_algorithm, FoBA, best_algorithm_list, regret_list, weighted_ranks] = self._fraction_of_best_algorithm(data_indices, cur_epsilon_scope, cur_scope_scope)


        [_, left_FoBA, _, left_regret_list, weighted_ranks1] = self._fraction_of_best_algorithm(left_indices, left_epsilon_scope, left_scope_scope)

        [_, right_FoBA, _, right_regret_list, weighted_ranks2] = self._fraction_of_best_algorithm(right_indices, right_epsilon_scope, right_scope_scope)


        if any(var is None for var in [best_algorithm, FoBA, regret_list, left_FoBA, left_regret_list, right_FoBA, right_regret_list]):
            return None, None, None, None, None, None
        NIV = self.getNIV(FoBA, regret_list)
        left_NIV = self.getNIV(left_FoBA, left_regret_list)
        right_NIV = self.getNIV(right_FoBA, right_regret_list)
        return best_algorithm, best_algorithm_list, max(FoBA) / sum(FoBA), FoBA, sum(FoBA), NIV - (left_NIV + right_NIV), weighted_ranks

    def get_keys_with_min_value(self, d):
        # 找到字典中的最小值
        min_value = min(d.values())

        # 找到所有值等于最小值的键
        keys_with_min_value = [key for key, value in d.items() if value == min_value]

        return keys_with_min_value

    def count_elements_in_lists(self, lists):
        # 将所有列表合并成一个列表
        combined_list = []
        for lst in lists:
            combined_list.extend(lst)

        # 使用 Counter 统计每个元素的出现次数
        element_counts = Counter(combined_list)

        return element_counts


    def _fraction_of_best_algorithm(self, indices, epsilon_scope, scope_scope):
        best_algorithm_list = []
        all_algorithm_rank_list = []
        indices_tuple = tuple(indices)
        epsilon_scope_tuple = tuple(epsilon_scope)
        metric_type = self.metric_type
        raw_value = self.fraction_cache.get(indices_tuple, -1)
        if raw_value != -1:
            return raw_value
            # ret_data = raw_value.get(epsilon_scope_tuple, -1)
            # if ret_data != -1:
            #     if ret_data is None:
            #         print('xxx')
            #     return ret_data
        else:
            m = 0
            regret_list = [0] * len(self.algorithm_list)
            for epsilon in np.arange(epsilon_scope[0], round(epsilon_scope[1]+0.01, 2), 0.01):
                if epsilon > 1.00:
                    continue
                if round(epsilon, 2) > epsilon_scope[1]:
                    continue
                m += 1
                epsilon_str = f'{epsilon:.2f}'
                cur_error_data = self.error_data[epsilon_str]
                for i in indices:
                    # 找到对应索引处的最小值对应的key
                    if metric_type != 'T':
                        min_key = min(cur_error_data, key=lambda k: cur_error_data[k][i])

                        algorithm_rank_list = sorted(cur_error_data, key=lambda k: cur_error_data[k][i])

                        min_key_list = [key for key in cur_error_data.keys() if cur_error_data[key][i] < cur_error_data[min_key][i]*1.2]
                    else:
                        min_key = min(cur_error_data, key=lambda k: cur_error_data[k][i][0])

                        algorithm_rank_list = sorted(cur_error_data, key=lambda k: cur_error_data[k][i][0])

                        min_key_list = [key for key in cur_error_data.keys() if
                                        cur_error_data[key][i][0] <= cur_error_data[min_key][i][0] * 1.2]
                        # if len(min_key_list) == 0:
                        #     print('''xxx''')
                    for keyI, key in enumerate(cur_error_data.keys()):
                        if metric_type != 'T':
                            regret_list[keyI] += cur_error_data[key][i] / (0.00001 if cur_error_data[min_key][i] == 0 else cur_error_data[min_key][i])
                            if math.isnan(regret_list[keyI]):
                                print('xxx')
                        else:
                            for scope in np.arange(scope_scope[0], round(scope_scope[1]+0.1, 1), 0.1):
                                scope_idx = round(scope*10) - 1
                                if scope_idx >= 9:
                                    scope_idx = 9
                                regret_list[keyI] += cur_error_data[key][i][scope_idx] / (
                                    0.00001 if cur_error_data[min_key][i][scope_idx] == 0 else cur_error_data[min_key][i][scope_idx])
                    all_algorithm_rank_list.append(algorithm_rank_list)
                    best_algorithm_list.append(min_key_list)
            if len(best_algorithm_list) == 0:
                return [None, None, None, None]
            for i in range(len(regret_list)):
                regret_list[i] /= len(best_algorithm_list)
            best_algorithm_counter = self.count_elements_in_lists(best_algorithm_list)
            # most_best_algorithm_fraction = best_algorithm_counter.most_common(1)[0][1] / len(best_algorithm_list)
            best_algorithm_fraction = list(best_algorithm_counter.values())
            # best_algorithm_fraction = list(map(lambda d: d/len(best_algorithm_list), best_algorithm_fraction))
            most_best_algorithm = best_algorithm_counter.most_common(1)[0][0]
            best_algorithm_list = list(best_algorithm_counter.keys())
            # self.fraction_cache[indices_tuple] = self.fraction_cache.get(indices_tuple, {})
            # self.fraction_cache[indices_tuple][epsilon_scope_tuple] = [most_best_algorithm, best_algorithm_fraction, best_algorithm_list, regret_list]
            # if self.fraction_cache[indices_tuple][epsilon_scope_tuple] is None:
            #     print('xxx')

            # 计算每个元素在不同排名的出现次数
            rank_count = defaultdict(lambda: defaultdict(int))
            total_rankings = len(all_algorithm_rank_list)

            for ranking in all_algorithm_rank_list:
                for position, key in enumerate(ranking, start=1):
                    rank_count[key][position] += 1

            # 计算加权排名
            weighted_ranks = {}
            for key, positions in rank_count.items():
                weighted_rank = sum((count / total_rankings) * pos for pos, count in positions.items())
                weighted_ranks[key] = weighted_rank


            return [most_best_algorithm, best_algorithm_fraction, best_algorithm_list, regret_list, weighted_ranks]

    def getNIV(self, FoBA, regret_list):
        type = self.dt_algorithm
        if type == 'BAC':
            NIV = 1
            for f in FoBA:
                NIV -= 1 / (f * f)
            return NIV
        elif type == 'GRC':
            return self.dpGRC(FoBA, regret_list)
        elif type == 'MARC':
            return sum(regret_list) / len(regret_list)
        elif type == 'RVC':
            avg_regret = sum(regret_list) / len(regret_list)
            return sum(list(map(lambda x: (x - avg_regret) ** 2, regret_list))) / len(regret_list)

    def _error_calculation(self, data, noise_data, metric):
        metric_func = getattr(metrics_utils, metric)
        error = metric_func(data, noise_data)
        return error

    def dpGRC(self, A, B):
        n = len(A)

        # 将 A 和 B 按照 B 排序
        sorted_indices = sorted(range(n), key=lambda i: B[i])
        A_sorted = [A[i] for i in sorted_indices]
        B_sorted = [B[i] for i in sorted_indices]

        # dp[i] 表示前 i 个群组合并后的最小目标值
        dp = [float('inf')] * (n + 1)
        dp[0] = 0  # 没有群组时，目标值为 0

        # prefix_sum 用来存储群组数量的前缀和
        prefix_sum = [0] * (n + 1)

        for i in range(n):
            prefix_sum[i + 1] = prefix_sum[i] + A_sorted[i]

        # 状态转移
        for i in range(1, n + 1):
            # 遍历从 j 到 i 合并的情况
            for j in range(i):
                total_count = prefix_sum[i] - prefix_sum[j]
                # 计算合并后的特征值 V（加权平均）
                # total_feature = sum(B_sorted[k] * A_sorted[k] for k in range(j, i)) / total_count
                dp[i] = min(dp[i], dp[j] + 1 / total_count)

        return dp[n]


    def _node_impurity(self, y):
        # 使用基尼不纯度或熵来计算节点不纯度，简单起见，这里使用基尼不纯度
        classes, counts = np.unique(y, return_counts=True)
        p = counts / len(y)
        gini = 1 - np.sum(p ** 2)
        return gini

    def _create_leaf(self, y):
        pass

    def predict(self, X):
        return np.array([self._predict_sample(x, self.tree) for x in X])

    def _predict_sample(self, x, tree):
        # 递归遍历树以预测样本类别
        if not isinstance(tree, dict):
            return tree
        feature, split = tree["feature"], tree["split"]
        if x[feature] <= split:
            return self._predict_sample(x, tree["left"])
        else:
            return self._predict_sample(x, tree["right"])

    def visualize_tree(self, filename="tree"):
        # 创建Graphviz的有向图对象
        dot = Digraph()
        self._add_nodes_edges(self.tree, dot)
        # 将图保存为文件
        dot.render(filename, format="png", cleanup=True)
        print(f"决策树图已保存为 {filename}.png")

    def _add_nodes_edges(self, node, dot, parent=None, edge_label=""):
        # 如果节点是叶节点，标记叶节点
        if node is None:
            return
        if "feature" not in node:
            node_label = f"{str(node['best_algorithm'])} {str(node['FoBA'])} / {node['num']}"
            dot.node(str(id(node)), label=node_label, shape="box", style="filled", color="lightgrey")
            if parent:
                dot.edge(parent, str(id(node)), label=edge_label)
            return

        # 创建分割特征和阈值的节点
        node_label = f"{node['feature']} <= {node['split']}"
        dot.node(str(id(node)), label=node_label, shape="ellipse", style="filled", color="lightblue")

        # 连接到父节点
        if parent:
            dot.edge(parent, str(id(node)), label=edge_label)

        # 递归添加左子树和右子树
        self._add_nodes_edges(node["left"], dot, parent=str(id(node)), edge_label="True")
        self._add_nodes_edges(node["right"], dot, parent=str(id(node)), edge_label="False")





sub_dt_algorithm = [
                    'BAC',
    # 'GRC',
    #                 'MARC',
                    # 'RVC'
]

    # 获取特征向量
def decision_tree_train(version, metrics, metrics_type_map, epsilon):
    for metric in metrics:
        for dt_algorithm in sub_dt_algorithm:
            histogram_feature = pd.read_csv(f"raw_data/train/{version}_{metric}_{'nnoisy'}_generated_lists_features.csv")
            # 获取直方图数据
            with open(f'raw_data/train/{version}_{metric}_generated_lists.json') as f:
                histograms_data = json.load(f)
                histograms_data = np.array(histograms_data, dtype=object)
            start = time.time()
            dt = DecisionTree(version, metric, dt_algorithm, metrics_type_map[metric], epsilon)

            dt.fit(histogram_feature, histograms_data, epsilon)

            dt.visualize_tree(f"output/{version}_decision_tree_{metric}_{dt_algorithm}.png")
            with open(f'output/{version}_decision_tree_{metric}_{dt_algorithm}_{epsilon}.json', 'w') as f:
                json.dump(dt.tree, f, cls=MyJSONEncoder)

            end = time.time()

            print(f'{metric}_{dt_algorithm}决策树训练时间开销: {end-start} s')



