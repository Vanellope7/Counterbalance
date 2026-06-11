import copy
import itertools
import json
import random
from collections import defaultdict, Counter
import time

import numpy as np
import pandas as pd
from matplotlib import pyplot as plt
from matplotlib.ticker import PercentFormatter
from numpy.ma.core import argmax
from scipy.optimize import minimize
from scipy.stats import stats

# from torch.utils.tensorboard.summary import histogram

import metrics_utils
import utils
import statsmodels.stats.api as sms

class MyJSONEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.integer):
            return int(obj)
        if isinstance(obj, np.floating):
            return float(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super(MyJSONEncoder, self).default(obj)

def count_leaves(node):
    if node is None:
        return 0  # 如果当前节点是空，返回 0
    left = node.get('left', None)
    right = node.get('right', None)
    if left is None and right is None:  # 判断是否为叶子节点
        return 1
    # 否则，递归计算左子树和右子树的叶子节点数量
    return count_leaves(left) + count_leaves(right)


def calculate_leaf_avg_FoBA(node):
    algorithm_counter = []
    def dfs(node):
        if node is None:
            return (0, 0)  # (属性值的总和, 叶子节点数量)
        left = node.get('left', None)
        right = node.get('right', None)
        if left is None and right is None:  # 判断是否为叶子节点
            algorithm_counter.append(node['best_algorithm'][argmax(node['FoBA_list'])])
            return (max(node['FoBA'])/node['num'] if type(node['FoBA']) == list else node['FoBA'], 1)
        # 递归计算左子树和右子树的总和与叶子节点数量
        left_sum, left_count = dfs(left)
        right_sum, right_count = dfs(right)
        return (left_sum + right_sum, left_count + right_count)
    total_sum, total_count = dfs(node)
    print(Counter(algorithm_counter))
    return total_sum / total_count if total_count > 0 else 0  # 防止除以 0


def get_avg_dp_output(data, metric, metric_type, algorithm, epsilon, time):
    func = getattr(utils, 'run' + algorithm)
    metric_func = getattr(metrics_utils, metric)
    avg_error = 0
    # error_list = []
    data = np.array(data)
    data = data.astype(int)
    for i in range(time):

        noise_data = func(data, epsilon)
        if metric_type == 'T':
            error = metric_func(data, noise_data, 0.5)
            # error_list.append(error)
            avg_error += error / time
        else:
            error = metric_func(data, noise_data)
            # error_list.append(error)
            avg_error += error / time
        # error += metric_func(data, noise_data)/time
    return avg_error #, np.var(error_list), sms.DescrStatsW(data).tconfint_mean()

def get_best_algorithm_v2(version, data_features, sub_dt, metric):
    cur_metrics = metric.split('-')
    # algorithm_list = []
    # percent_list = []
    # for metric in cur_metrics:
    #     algorithm, percent = get_best_algorithm(version, data_features, sub_dt, metric)
    #     algorithm_list.append(algorithm)
    #     percent_list.append(percent)

    algorithm_map = {}
    for metric in cur_metrics:
        algorithm, nums = get_best_algorithm(version, data_features, sub_dt, metric)
        if sum(nums) != 0:
            # percents = [num / sum(nums) for num in nums]
            new_map = dict(zip(algorithm, nums))
            for key in new_map.keys():
                algorithm_map[key] = algorithm_map.get(key, 0) + new_map[key]
            return random.choices(list(algorithm_map.keys()), weights=list(algorithm_map.values()), k=1)
        else:
            return 'Laplace'

def getCI(data, ci=95):
    alpha = (100 - ci) / 100
    lower = np.percentile(data, alpha/2 * 100)
    upper = np.percentile(data, (1 - alpha/2) * 100)
    return lower, upper

def vagueCompare(my_dt_map, key_list):
    temp = [int(v) for v in key_list.copy()]

    fk = '-'.join(key_list)
    if my_dt_map.get(fk, None) is not None:
        return my_dt_map.get(fk)
    for key in my_dt_map:
        if key != 'other':
            cur_key_list = [int(v) for v in key.split('-')]
            diffVal = sum([abs(a-b) for a, b in zip(temp, cur_key_list)])
            if diffVal <= 3:
                return my_dt_map[key]
    # for i in range(len(temp)):
    #     temp[i] += 1
    #     fk = '-'.join(key_list)
    #     if my_dt_map.get(fk, None) is not None:
    #         return my_dt_map.get(fk)
    #     temp[i] -= 2
    #     fk = '-'.join(key_list)
    #     if my_dt_map.get(fk, None) is not None:
    #         return my_dt_map.get(fk)
    #     temp[i] += 1
    return my_dt_map['other']


def get_best_algorithm(version, data_features, sub_dt, metric, epsilon, name):
    filename = f"newDT/{version}_{metric}_{name}_{round(epsilon, 2)}_newDT.json"
    with open(filename, 'r') as f:
        my_dt_map = json.load(f)
    key_list = []
    sub_map = {
        'Max': 10,
        'max_significance': 0.1,
        'sMax': 10,
        'Sum': 500,
        'Min': 5,
        'Mean': 5,
        'Variance': 1000
    }
    for data_feature in sub_map.keys():
        key = str(round(data_features[data_feature] / sub_map[data_feature]))
        key_list.append(key)
    fk = '-'.join(key_list)
    # print(my_dt_map.get(fk, None))
    return vagueCompare(my_dt_map, key_list)
    # if my_dt_map.get(fk, None) is None:
    #     return my_dt_map['other']
    # else:
    #     return my_dt_map[fk]

    # with open(f'output/{version}_decision_tree_{metric}_{sub_dt}_{epsilon}.json', 'r') as f:
    #     tree = json.load(f)
    #
    #     while tree is not None:
    #         if 'feature' not in tree:
    #             return tree['best_algorithm'][argmax(tree['FoBA_list'])], tree['FoBA']
    #             # return tree['best_algorithm'][tree['FoBA'].index(max(tree['FoBA']))], max(tree['FoBA'])
    #             # return random.choices(tree['best_algorithm'], weights=tree['FoBA'], k=1)[0]
    #             # return {'algorithm': tree['best_algorithm'], 'FoBA': tree['FoBA']} # 返回叶子节点的最佳算法及其
    #         featureValue = data_features[tree['feature']]
    #         if featureValue <= tree['split']:
    #             if tree['left'] is None:
    #                 return tree['best_algorithm'], tree['FoBA']
    #             tree = tree['left']
    #         else:
    #             if tree['right'] is None:
    #                 return tree['best_algorithm'], tree['FoBA']
    #             tree = tree['right']
    # return 'Unknown Algorithm', 0 # , 'FoBA': 0} # 如果无法决策

def get_keys_with_min_value(d):
    # 找到字典中的最小值
    min_value = min(d.values())

    # 找到所有值等于最小值的键
    keys_with_min_value = [key for key, value in d.items() if value <= min_value*1.1]

    return keys_with_min_value

def generate_data_with_kurtosis(target_kurtosis_range=(-1.1, -0.9), size=4, data_range=(0, 100), num_samples=1):
    """
    生成峰度在指定范围内的数据列表

    参数:
    - target_kurtosis_range: 目标峰度范围(默认0.9-1.1)
    - size: 每个列表的数据量(默认100)
    - data_range: 数据范围(默认0-100)
    - num_samples: 要生成的列表数量(默认1)

    返回:
    - 包含num_samples个列表的列表，每个列表满足峰度要求
    """
    results = []

    for _ in range(num_samples):
        # 初始随机数据
        data = np.random.randint(data_range[0], data_range[1] + 1, size)

        # 调整数据以满足峰度要求
        def objective(x):
            current_kurtosis = stats.kurtosis(x, fisher=False)  # 使用Pearson定义(正态分布=3)
            target = np.mean(target_kurtosis_range) + 3  # 转换为Pearson定义
            return (current_kurtosis - target) ** 2

        # 优化调整数据
        bounds = [(data_range[0], data_range[1]) for _ in range(size)]
        res = minimize(objective, data, bounds=bounds, method='L-BFGS-B')

        # 四舍五入为整数
        adjusted_data = np.round(res.x).astype(int)
        adjusted_data = np.clip(adjusted_data, data_range[0], data_range[1])

        # 检查最终峰度
        final_kurtosis = stats.kurtosis(adjusted_data, fisher=False) - 3  # 转换为超额峰度
        if target_kurtosis_range[0] <= final_kurtosis <= target_kurtosis_range[1]:
            results.append(adjusted_data.tolist())
        else:
            # 如果未满足要求，可以重试或接受近似值
            results.append(adjusted_data.tolist())

    return results if num_samples > 1 else results[0]


algorithm_list = ['DAWA', 'Privelet', 'MWEM', 'Laplace', 'PHP', 'EFPA', 'DPcube', 'AHP'] #['DAWA', 'Privelet', 'MWEM', 'HB', 'DPcube', 'Laplace', 'AHP', 'PHP', 'EFPA']
sub_dt_algorithm = [
    'BAC',
    # 'GRC',
    #                 'MARC',
    # 'RVC'
]

sub_dt_algorithm_map = defaultdict(int)

def get_new_best_algorithm(version, data, metrics, epsilon, name):
    vectors = [0]*8
    for metric in metrics:
        filename = f"new_new_DT/{version}_{metric}_{name}_{round(epsilon, 2)}_newDT.json"
        with open(filename, 'r') as f:
            vector = json.load(f)[0]
            for i, v in enumerate(vector):
                vectors[i] += v
    return algorithm_list[vectors.index(max(vectors))]


def new_evaluation(version, metrics, metrics_type_map, epsilon):
    test_list = [item for k in range(7, 21) for item in
                     generate_data_with_kurtosis(target_kurtosis_range=(-2.1, -1.9), size=k, num_samples=8)]
    ret = {}

    # 计算每个列表的统计量
    for cur in [test_list]:  # test_dataset
        dataset = cur
        min_key_agg_list = []
        algorithm_effect_list = [0]*10
        for data in dataset:
            recommended_algorithm = get_new_best_algorithm(version, data, metrics, round(epsilon, 2), '(-2)')
            for metric in metrics:
                temp = {}
                for algorithm in algorithm_list:
                    loss = get_avg_dp_output(data, metric, metrics_type_map[metric], algorithm, round(epsilon, 2), 200)
                    temp[algorithm] = loss
                for i, algorithm in enumerate(algorithm_list):
                    temp[algorithm] /= min(list(temp.values()))
                    algorithm_effect_list[i+2] += temp[algorithm] / len(dataset)
                algorithm_effect_list[0] += temp[recommended_algorithm] / len(dataset)
        print(algorithm_effect_list)




